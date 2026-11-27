# brewing/brew_failed — Базовая история brew_failed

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
| `03_paid` | `{"Paid":{"payment_id":"13"}}` | `{"Brewing":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","reservation_id":"7"}}`; команды `[{"Brew":{"recipe":"Espresso"}}]` |
| `04_brew_failed` | `"BrewFailed"` | `{"BrewFailed":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","pending":"RefundAndRelease","reservation_id":"7"}}`; команды `[{"Refund":{"payment_id":"13"}},{"Release":{"reservation_id":"7"}}]` |
| `04_brew_failed_ack_released` | `{"ReleaseFinished":"Confirmed"}` | `{"BrewFailed":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","pending":{"Refund":{"release":"Confirmed"}},"reservation_id":"7"}}`; команды `[]` |
| `04_brew_failed_result_refunded` | `{"RefundFinished":"Confirmed"}` | `{"Failed":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reason":"BrewFailed"}}`; команды `[]` |
| `05_repeat_brew_failed` | `"BrewFailed"` | отказ `UnexpectedEvent`; состояние `FailedBrewFailed` сохранено, команд нет |

## Итог

`{"Failed":{"order":{"id":"42","recipe":"Espresso","price":"250"},"reason":"BrewFailed"}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
