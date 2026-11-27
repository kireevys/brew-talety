# negative/failed_payment_failed_unexpected — Все недопустимые события: FailedPaymentFailed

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
| `03_paymentfailed` | `"PaymentFailed"` | `{"PaymentDeclined":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reservation_id":"7"}}`; команды `[{"Release":{"reservation_id":"7"}}]` |
| `03_paymentfailed_ack_released` | `{"ReleaseFinished":"Confirmed"}` | `{"Failed":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reason":"PaymentFailed"}}`; команды `[]` |
| `03a_1_refunded` | `{"RefundFinished":"Confirmed"}` | отказ `UnexpectedEvent`; состояние сохранено, команд нет |
| `03a_2_refundfailed` | `{"RefundFinished":"Refused"}` | отказ `UnexpectedEvent`; состояние сохранено, команд нет |
| `04_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | отказ `AlreadyStarted`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `05_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | отказ `AlreadyStarted`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `06_start` | `{"Start":{"order":{"id":"43","price":"300","recipe":"Espresso"}}}` | отказ `AlreadyStarted`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `07_reserved` | `{"Reserved":{"reservation_id":"7"}}` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `08_reserved` | `{"Reserved":{"reservation_id":"7"}}` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `09_reserved` | `{"Reserved":{"reservation_id":"999"}}` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `10_paymentdeadlineexpired` | `{"Deadline":"Payment"}` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `11_paymentdeadlineexpired` | `{"Deadline":"Payment"}` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `12_reservationfailed` | `"ReservationFailed"` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `13_reservationfailed` | `"ReservationFailed"` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `14_paid` | `{"Paid":{"payment_id":"13"}}` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `15_paid` | `{"Paid":{"payment_id":"13"}}` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `16_paid` | `{"Paid":{"payment_id":"888"}}` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `17_paymentfailed` | `"PaymentFailed"` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `18_paymentfailed` | `"PaymentFailed"` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `19_brewed` | `"Brewed"` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `20_brewed` | `"Brewed"` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `21_brewfailed` | `"BrewFailed"` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |
| `22_brewfailed` | `"BrewFailed"` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |



## Итог

`{"Failed":{"order":{"id":"42","recipe":"Espresso","price":"250"},"reason":"PaymentFailed"}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
