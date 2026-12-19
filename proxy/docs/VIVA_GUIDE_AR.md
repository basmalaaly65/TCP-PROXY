# دليل المناقشة (Viva Guide) — شرح كل سطر ومنطق مشروع TraceGate

الدليل ده مكتوب مخصوص علشان كل عضو في التيم يقدر يشرح المشروع **سطر سطر** قدام الدكتور بثقة، خصوصاً الأسئلة الصعبة في `Systems Programming` والبونص.

---

## 1. ليه اخترنا لغة C11 + Linux `epoll`؟
- **الميزة الأساسية**: مش بنعمل Thread لكل Client (لأن 10,000 Client = 10,000 Stack × 8 MB = جيجابايت RAM!).
- بنستخدم **Single-threaded non-blocking event loop** عن طريق `epoll_create1` و `epoll_wait`.
- لما نعمل `accept4(..., SOCK_NONBLOCK | SOCK_CLOEXEC)` الـ Kernel بيدّينا Socket مش بتقف أبداً؛ لو مفيش داتا بترجع فوراً `EAGAIN` أو `EWOULDBLOCK` بدل ما توقف الـ thread.
- بنخزن عنوان الـ `tg_conn_t` جوه `ev.data.ptr` وبنستخدم **أقل بت (LSB pointer tagging)** عشان نفرّق هل الحدث جاي من الـ Client (`0`) ولا من الـ Upstream (`1`) من غير أي memory زيادة!

## 2. الـ Half-Close (`SHUT_WR`) والـ Partial Writes (سؤال امتحان مشهور جداً!)
- **مشكلة**: لو Client بعت رسالة وعمل `shutdown(fd, SHUT_WR)` فوراً قبل ما يستقبل الرد، أي proxy ساذج لو عمل `close()` أول ما يشوف `EOF` هيضيّع باقي الرد!
- **الحل في `src/proxy.c`**:
  - بنفصل حالتين: `client_eof` و `upstream_shut_wr`.
  - أول ما نلاقي `EOF` من الـ Client، بنستنى لحد ما `c2u` Ring Buffer يفضى تماماً، وبعدين نعمل `shutdown(upstream_fd, SHUT_WR)`.
  - ومش بنقفل الاتصال غير لما الاتجاهين الاتنين يخلصوا (`client_shut_wr && upstream_shut_wr`).

## 3. الـ Ring Buffer والـ Backpressure (`src/ringbuf.c`)
- **ليه مش Linear Buffer + `memmove()`؟** لأن `memmove` تكلفته `O(N)` مع كل partial write. الـ Ring Buffer بيشتغل `O(1)` بمؤشرين `head` و `tail`.
- **إزاي بنمنع انفجار الذاكرة لو Client بطيء؟**
  - لما `u2c` buffer يتملي (`tg_ringbuf_is_full`), الدالة `conn_update_events` **بتشيل `EPOLLIN`** من الـ Upstream Socket!
  - ده اسمه **TCP Backpressure**: الـ Kernel بيملأ Receive Buffer عنده وبيقلل الـ TCP Window للسيرفر، فالسيرفر بيهدي تلقائياً، وبنزوّد عدّاد `backpressure_events`.

## 4. أسئلة البونص (الأبحاث والخوارزميات)

### أ) HDR-Style Log-Linear Latency Histogram (`src/hdr_histogram.c`)
- **المشكلة اللي بيحلها**: لو حفظنا كل Latency في Array عشان نحسب `p99`، الذاكرة بتكبر `O(N)` والترتيب `O(N log N)`.
- **الفكرة (Gil Tene)**: بنقسم القيم لـ Octaves لوغاريتمية عن طريق `__builtin_clzll(value)` (أمر CPU واحد في `O(1)`)، وكل Octave مقسّم لـ `16` sub-bucket خطي (`SUB_BITS = 4`).
- **النتيجة**: تغطية من `1 µs` لأكتر من 35 دقيقة، خطأ نسبي أقل من `~3.1%` (وغالباً `<1.6%` باستخدام midpoint)، وذاكرة ثابتة ~**3.6 KiB** فقط!
- **Thread-safety**: التحديث بيتم بـ `_Atomic uint64_t` و CAS loop للـ `min`/`max` (Lock-free!).

### ب) Welford + EWMA + Page's CUSUM (`src/anomaly.c`)
- **ليه مش Threshold عادي زي `latency > 50ms`؟** لأنك ممكن يحصل **drift** بسيط مستمر (مثلاً من `1ms` لـ `2.5ms`) ومحدش يلاحظه، أو Spike واحدة عابرة تعمل False Alarm.
- **Welford (1962)**: بيحسب الـ Mean والـ Variance (`m2`) في `O(1)` ذاكرة ومن غير floating-point cancellation error.
- **Page's CUSUM (1954)**:
  $$S_t = \max(0, S_{t-1} + (z_t - k)) \quad\text{where}\quad z_t = \frac{x_t - \mu_0}{\sigma_0}$$
  - لو حصل Spike واحدة ورجع طبيعي، `S_t` بيرجع للصفر.
  - لو حصل تحوّل مستمر، `S_t` بيتراكم ويعدي `h = 5.0` فيطلق **Drift Alarm**!

### ج) Power-of-Two-Choices (P2C) + Peak-EWMA + Circuit Breaker (`src/balancer.c`)
- **المصدر البحثي**: **Mitzenmacher (2001)** و **Twitter Finagle / Envoy Peak-EWMA**.
- **ليه P2C أحسن من Round-Robin؟** في Round-Robin لو في Backend بطيء أو مهنّج هياخد نفس نسبة الترافيك ويدمر الـ `p99`. وفي Least-Conn مبيفرقش بين Backend سريع وBackend بطيء.
- **المعادلة**: بنختار 2 Backends عشوائيين (`xorshift64*`) وبنحسب لكل واحد:
  $$\text{score} = (\text{active\_conns} + 1) \times \text{PeakEWMA\_RTT}$$
  والـ Peak-EWMA بيطلع فوراً عند أول ارتفاع في الـ latency (peak tracking) وبينزل بالتدريج بـ exponential decay (`e^{-dt/\tau}`).
- **Circuit Breaker**: 3 حالات: `CLOSED` (طبيعي) → بعد 3 أخطاء متتالية يروح `OPEN` (معزول) → بعد `cooldown` يروح `HALF_OPEN` (يجرّب اتصال واحد بس) → لو نجح يرجع `CLOSED`، ولو فشل يضاعف الـ `cooldown` (**Exponential Backoff**).

### د) Linux `splice(2)` Zero-Copy مع Fallback (`src/proxy.c`)
- لما `zero_copy` يكون مفعّل ومفيش Rate Limiting، بننقل الداتا من Socket لـ Kernel Pipe ومن الـ Pipe للـ Socket التاني بـ `splice()` من غير ما تنسخها لـ User-space memory.
- لو الـ Kernel/Container مش داعم `splice` على sockets (زي بعض بيئات gVisor)، بنمسك `EINVAL`/`ENOSYS` ونرجع تلقائياً للـ Ring Buffer العادي من غير ما نخسر بايت واحد، وبنسجل ده في `zero_copy_fallbacks`.

## 5. أسئلة سريعة متوقعة من الدكتور
1. **ليه عملتم `signal(SIGPIPE, SIG_IGN)`؟** علشان لو Client قفل الـ socket فجأة وإحنا بنكتب عليه، النظام ميبعتش `SIGPIPE` ويقفل الـ proxy كله؛ بدل كده `write()` بترجع `-1` و `errno = EPIPE` ونقفل الاتصال ده بس بنظافة.
2. **ليه استخدمتم `CLOCK_MONOTONIC` بدل `gettimeofday`؟** علشان ساعة النظام ممكن ترجع لورا مع تحديث NTP وتطلّع latency بالسالب. `CLOCK_MONOTONIC` بتزيد دايماً بثبات.
3. **ليه `accept4` جوه `for(;;)` loop؟** عشان لو وصل 20 اتصال مع بعض قبل ما `epoll_wait` تشتغل، نقبلهم كلهم لحد ما ترجع `EAGAIN`.
