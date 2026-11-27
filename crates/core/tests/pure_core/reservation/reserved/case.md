# reservation/reserved — Базовая история reserved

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
| `03_deadline_expired` | `{"Deadline":"Payment"}` | `{"PaymentTimedOut":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reservation_id":"7"}}`; команды `[{"Release":{"reservation_id":"7"}}]` |
| `04_repeat_deadline` | `{"Deadline":"Payment"}` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `04_repeat_deadline_ack_released` | `{"ReleaseFinished":"Confirmed"}` | `{"RequireMeatEngine":{"issue":{"Release":{"reason":"PaymentTimedOut","reservation_id":"7","result":"Confirmed"}},"order":{"id":"42","price":"250","recipe":"Espresso"}}}`; команды `[{"CallMeatEngine":{"order_id":"42"}}]` |

## Итог

`{"RequireMeatEngine":{"issue":{"Release":{"reason":"PaymentTimedOut","reservation_id":"7","result":"Confirmed"}},"order":{"id":"42","price":"250","recipe":"Espresso"}}}`.
