# payment/payment_failed — Базовая история payment_failed

## Бизнес-правило

Базовый путь из существующего набора; повторные и несвоевременные события не повторяют уже выданные команды.

Источник ожиданий: [контракт README](../../../../../../README.md), `OrderMachine::transition`; ожидания заданы до генерации снапшота.

## Предусловия и данные

Денежные поля `price` и `amount` — точные десятичные строки в рублях; идентификаторы — десятичные строки в диапазоне u64.

Начальное состояние — `Uninitialized`; все промежуточные состояния получены событиями, не подставлены напрямую. Заказ `{"id":"42","recipe":"Espresso","price":"250"}`, reservation_id=`7`, payment_id=`13`. Полные данные каждого входа приведены ниже; для отвергнутого входа payload не заменяет сохранённые данные.

## Шаги и ожидания

| Шаг | Вход | Ожидаемый результат |
| --- | --- | --- |
| `01_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | `{"Reserving":{"order":{"id":"42","price":"250","recipe":"Espresso"}}}`; команды `[{"Reserve":{"recipe":"Espresso"}}]` |
| `02_reserved` | `{"Reserved":{"reservation_id":"7"}}` | `{"Reserved":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reservation_id":"7"}}`; команды `[{"Charge":{"order_id":"42","amount":"250"}}]` |
| `03_payment_failed` | `"PaymentFailed"` | `{"PaymentDeclined":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reservation_id":"7"}}`; команды `[{"Release":{"reservation_id":"7"}}]` |
| `03_payment_failed_ack_released` | `{"ReleaseFinished":"Confirmed"}` | `{"Failed":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reason":"PaymentFailed"}}`; команды `[]` |
| `04_repeat_payment_failed` | `"PaymentFailed"` | отказ `UnexpectedEvent`; состояние `FailedPaymentFailed` сохранено, команд нет |

## Итог

`{"Failed":{"order":{"id":"42","recipe":"Espresso","price":"250"},"reason":"PaymentFailed"}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
