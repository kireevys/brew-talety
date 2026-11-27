# order/start — Базовая история start

## Бизнес-правило

Базовый путь из существующего набора; повторные и несвоевременные события не повторяют уже выданные команды.

Источник ожиданий: [контракт README](../../../../../../README.md), `OrderMachine::transition`; ожидания заданы до генерации снапшота.

## Предусловия и данные

Денежные поля `price` и `amount` — точные десятичные строки в рублях; идентификаторы — десятичные строки в диапазоне u64.

Начальное состояние — `Uninitialized`; все промежуточные состояния получены событиями, не подставлены напрямую. Заказ `{"id":"42","recipe":"Espresso","price":"250"}`, reservation_id=`7`, payment_id=`13`. Полные данные каждого входа приведены ниже; для отвергнутого входа payload не заменяет сохранённые данные.

## Шаги и ожидания

| Шаг | Вход | Ожидаемый результат |
| --- | --- | --- |
| `00_deadline_before_start` | `{"Deadline":"Payment"}` | отказ `UnexpectedEvent`; состояние `Uninitialized` сохранено, команд нет |
| `01_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | `{"Reserving":{"order":{"id":"42","price":"250","recipe":"Espresso"}}}`; команды `[{"Reserve":{"recipe":"Espresso"}}]` |
| `02_deadline_while_reserving` | `{"Deadline":"Payment"}` | отказ `UnexpectedEvent`; состояние `Reserving` сохранено, команд нет |

## Итог

`{"Reserving":{"order":{"id":"42","price":"250","recipe":"Espresso"}}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
