# negative/failed_brew_failed_unexpected — Все недопустимые события: FailedBrewFailed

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
| `03_paid` | `{"Paid":{"payment_id":"13"}}` | `{"Brewing":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","reservation_id":"7"}}`; команды `[{"Brew":{"recipe":"Espresso"}}]` |
| `04_brewfailed` | `"BrewFailed"` | `{"BrewFailed":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","pending":"RefundAndRelease","reservation_id":"7"}}`; команды `[{"Refund":{"payment_id":"13"}},{"Release":{"reservation_id":"7"}}]` |
| `04_brewfailed_ack_released` | `{"ReleaseFinished":"Confirmed"}` | `{"BrewFailed":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","pending":{"Refund":{"release":"Confirmed"}},"reservation_id":"7"}}`; команды `[]` |
| `04_brewfailed_result_refunded` | `{"RefundFinished":"Confirmed"}` | `{"Failed":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reason":"BrewFailed"}}`; команды `[]` |
| `05_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | отказ `AlreadyStarted`; состояние `FailedBrewFailed` сохранено, команд нет |
| `06_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | отказ `AlreadyStarted`; состояние `FailedBrewFailed` сохранено, команд нет |
| `07_start` | `{"Start":{"order":{"id":"43","price":"300","recipe":"Espresso"}}}` | отказ `AlreadyStarted`; состояние `FailedBrewFailed` сохранено, команд нет |
| `08_reserved` | `{"Reserved":{"reservation_id":"7"}}` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `09_reserved` | `{"Reserved":{"reservation_id":"7"}}` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `10_reserved` | `{"Reserved":{"reservation_id":"999"}}` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `11_paymentdeadlineexpired` | `{"Deadline":"Payment"}` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `12_paymentdeadlineexpired` | `{"Deadline":"Payment"}` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `13_reservationfailed` | `"ReservationFailed"` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `14_reservationfailed` | `"ReservationFailed"` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `15_paid` | `{"Paid":{"payment_id":"13"}}` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `16_paid` | `{"Paid":{"payment_id":"13"}}` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `17_paid` | `{"Paid":{"payment_id":"888"}}` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `18_paymentfailed` | `"PaymentFailed"` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `19_paymentfailed` | `"PaymentFailed"` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `20_brewed` | `"Brewed"` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `21_brewed` | `"Brewed"` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `22_brewfailed` | `"BrewFailed"` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |
| `23_brewfailed` | `"BrewFailed"` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |

## Итог

`{"Failed":{"order":{"id":"42","recipe":"Espresso","price":"250"},"reason":"BrewFailed"}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
