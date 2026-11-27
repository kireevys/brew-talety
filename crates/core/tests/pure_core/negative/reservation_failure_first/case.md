# negative/reservation_failure_first — Порядок и повторы: reservation_failure_first

## Бизнес-правило

Принимается только допустимое в текущем состоянии событие. Отвергнутые преждевременные события не запоминаются; повтор после достижения подходящего состояния допустим. Первый принятый исход определяет последующие решения; повтор не выдаёт компенсацию или расход резерва снова.

Источник ожиданий: [контракт README](../../../../../../README.md), `OrderMachine::transition`; ожидания заданы до генерации снапшота.

## Предусловия и данные

Денежные поля `price` и `amount` — точные десятичные строки в рублях; идентификаторы — десятичные строки в диапазоне u64.

Начальное состояние — `Uninitialized`; все промежуточные состояния получены событиями, не подставлены напрямую. Заказ `{"id":"42","recipe":"Espresso","price":"250"}`, reservation_id=`7`, payment_id=`13`. Полные данные каждого входа приведены ниже; для отвергнутого входа payload не заменяет сохранённые данные.

## Шаги и ожидания

| Шаг | Вход | Ожидаемый результат |
| --- | --- | --- |
| `01_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | `{"Reserving":{"order":{"id":"42","price":"250","recipe":"Espresso"}}}`; команды `[{"Reserve":{"recipe":"Espresso"}}]` |
| `02_reservationfailed` | `"ReservationFailed"` | `{"Failed":{"order":{"id":"42","recipe":"Espresso","price":"250"},"reason":"ReservationFailed"}}`; команды `[]` |
| `03_reserved` | `{"Reserved":{"reservation_id":"7"}}` | отказ `UnexpectedEvent`; состояние `FailedReservationFailed` сохранено, команд нет |
| `04_paid` | `{"Paid":{"payment_id":"13"}}` | отказ `UnexpectedEvent`; состояние `FailedReservationFailed` сохранено, команд нет |

## Итог

`{"Failed":{"order":{"id":"42","recipe":"Espresso","price":"250"},"reason":"ReservationFailed"}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
