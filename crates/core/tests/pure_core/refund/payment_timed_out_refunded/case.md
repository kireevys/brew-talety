# refund/payment_timed_out_refunded

## Правило

Возврат после PaymentTimedOut: RefundFinished(Confirmed) → Failed, исходная причина сохраняется.

## Начальные данные

Uninitialized; заказ 101, Espresso, цена `"250.07"` руб.; резерв 202; платёж 303.

## Шаги

- `01_start`: Start → Reserving; Reserve(Espresso).
- `02_reserved`: Reserved → Reserved; Charge(101, "250.07").
- `03_paymentdeadlineexpired` — `{"Deadline":"Payment"}` → `{"PaymentTimedOut":{"order":{"id":"101","price":"250.07","recipe":"Espresso"},"reservation_id":"202"}}`. Команды `[{"Release":{"reservation_id":"202"}}]`.
- `04_paid` — `{"Paid":{"payment_id":"303"}}` → `{"LatePayment":{"order":{"id":"101","price":"250.07","recipe":"Espresso"},"payment_id":"303","pending":"RefundAndRelease","reservation_id":"202"}}`. Команды `[{"Refund":{"payment_id":"303"}}]`.
- `04_paid_ack_released` — `{"ReleaseFinished":"Confirmed"}` → `{"LatePayment":{"order":{"id":"101","price":"250.07","recipe":"Espresso"},"payment_id":"303","pending":{"Refund":{"release":"Confirmed"}},"reservation_id":"202"}}`. Команды `[]`.
- `05_start`: Start → AlreadyStarted; состояние не меняется, приказов нет.
- `06_start`: Start → AlreadyStarted; состояние не меняется, приказов нет.
- `07_reserved`: Reserved → UnexpectedEvent; состояние не меняется, приказов нет.
- `08_reserved`: Reserved → UnexpectedEvent; состояние не меняется, приказов нет.
- `09_paymentdeadlineexpired`: Deadline(Payment) → UnexpectedEvent; состояние не меняется, приказов нет.
- `10_reservationfailed`: ReservationFailed → UnexpectedEvent; состояние не меняется, приказов нет.
- `11_paid`: Paid → UnexpectedEvent; состояние не меняется, приказов нет.
- `12_paid`: Paid → UnexpectedEvent; состояние не меняется, приказов нет.
- `13_paymentfailed`: PaymentFailed → UnexpectedEvent; состояние не меняется, приказов нет.
- `14_brewed`: Brewed → UnexpectedEvent; состояние не меняется, приказов нет.
- `15_brewfailed`: BrewFailed → UnexpectedEvent; состояние не меняется, приказов нет.
- `16_refunded`: RefundFinished(Confirmed) → Failed(order, reason=PaymentTimedOut); приказов нет.
- `17_refunded`: RefundFinished(Confirmed) → UnexpectedEvent; состояние не меняется, приказов нет.
- `18_refundfailed`: RefundFinished(Refused) → UnexpectedEvent; состояние не меняется, приказов нет.
- `19_start`: Start → AlreadyStarted; состояние не меняется, приказов нет.
- `20_start`: Start → AlreadyStarted; состояние не меняется, приказов нет.
- `21_reserved`: Reserved → UnexpectedEvent; состояние не меняется, приказов нет.
- `22_reserved`: Reserved → UnexpectedEvent; состояние не меняется, приказов нет.
- `23_paymentdeadlineexpired`: Deadline(Payment) → UnexpectedEvent; состояние не меняется, приказов нет.
- `24_reservationfailed`: ReservationFailed → UnexpectedEvent; состояние не меняется, приказов нет.
- `25_paid`: Paid → UnexpectedEvent; состояние не меняется, приказов нет.
- `26_paid`: Paid → UnexpectedEvent; состояние не меняется, приказов нет.
- `27_paymentfailed`: PaymentFailed → UnexpectedEvent; состояние не меняется, приказов нет.
- `28_brewed`: Brewed → UnexpectedEvent; состояние не меняется, приказов нет.
- `29_brewfailed`: BrewFailed → UnexpectedEvent; состояние не меняется, приказов нет.

## Итог

Failed; заказ и исходная причина сохранены. Автоматического повтора Refund нет.
