# negative/payment_timed_out_unexpected — Все недопустимые события: PaymentTimedOut

## Бизнес-правило

Все недопустимые варианты, их повторы и изменённые payload отклоняются; Start → AlreadyStarted, прочие → UnexpectedEvent. Активный заказ после отказов может продолжить допустимый путь. Терминальные состояния сохраняют заказ и причину отказа.

Источник ожиданий: [контракт README](../../../../../../README.md), `OrderMachine::transition`; ожидания заданы до генерации снапшота.

## Предусловия и данные

Денежные поля `price` и `amount` — точные десятичные строки в рублях; идентификаторы — десятичные строки в диапазоне u64.

Начальное состояние — `Uninitialized`; все промежуточные состояния получены событиями, не подставлены напрямую. Заказ `{"id":"42","recipe":"Espresso","price":"250"}`, reservation_id=`7`, payment_id=`13`. Полные данные каждого входа приведены ниже; для отвергнутого входа payload не заменяет сохранённые данные.

## Шаги и ожидания

| Шаг | Вход | Ожидаемый результат |
| --- | --- | --- |
| `01_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | `{"Reserving":{"order":{"id":"42","price":"250","recipe":"Espresso"}}}`; команды `[{"Reserve":{"recipe":"Espresso"}}]` |
| `02_reserved` | `{"Reserved":{"reservation_id":"7"}}` | `{"Reserved":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reservation_id":"7"}}`; команды `[{"Charge":{"order_id":"42","amount":"250"}}]` |
| `03_paymentdeadlineexpired` | `{"Deadline":"Payment"}` | `{"PaymentTimedOut":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reservation_id":"7"}}`; команды `[{"Release":{"reservation_id":"7"}}]` |
| `03a_1_refunded` | `{"RefundFinished":"Confirmed"}` | отказ `UnexpectedEvent`; состояние сохранено, команд нет |
| `03a_2_refundfailed` | `{"RefundFinished":"Refused"}` | отказ `UnexpectedEvent`; состояние сохранено, команд нет |
| `04_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | отказ `AlreadyStarted`; состояние `PaymentTimedOut` сохранено, команд нет |
| `05_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | отказ `AlreadyStarted`; состояние `PaymentTimedOut` сохранено, команд нет |
| `06_start` | `{"Start":{"order":{"id":"43","price":"300","recipe":"Espresso"}}}` | отказ `AlreadyStarted`; состояние `PaymentTimedOut` сохранено, команд нет |
| `07_reserved` | `{"Reserved":{"reservation_id":"7"}}` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `08_reserved` | `{"Reserved":{"reservation_id":"7"}}` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `09_reserved` | `{"Reserved":{"reservation_id":"999"}}` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `10_paymentdeadlineexpired` | `{"Deadline":"Payment"}` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `11_paymentdeadlineexpired` | `{"Deadline":"Payment"}` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `12_reservationfailed` | `"ReservationFailed"` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `13_reservationfailed` | `"ReservationFailed"` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `14_paymentfailed` | `"PaymentFailed"` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `15_paymentfailed` | `"PaymentFailed"` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `16_brewed` | `"Brewed"` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `17_brewed` | `"Brewed"` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `18_brewfailed` | `"BrewFailed"` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `19_brewfailed` | `"BrewFailed"` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `20_paid_result_refunded` | `{"RefundFinished":"Confirmed"}` | `{"Failed":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reason":"PaymentTimedOut"}}`; команды `[]` |
| `20_paid` | `{"Paid":{"payment_id":"13"}}` | `{"LatePayment":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","pending":"RefundAndRelease","reservation_id":"7"}}`; команды `[{"Refund":{"payment_id":"13"}}]` |
| `20_paid_ack_released` | `{"ReleaseFinished":"Confirmed"}` | `{"LatePayment":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","pending":{"Refund":{"release":"Confirmed"}},"reservation_id":"7"}}`; команды `[]` |



## Итог

`{"Failed":{"order":{"id":"42","recipe":"Espresso","price":"250"},"reason":"PaymentTimedOut"}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
