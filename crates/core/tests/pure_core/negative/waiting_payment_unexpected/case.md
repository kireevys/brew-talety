# negative/waiting_payment_unexpected — Все недопустимые события: Reserved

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
| `02a_1_refunded` | `{"RefundFinished":"Confirmed"}` | отказ `UnexpectedEvent`; состояние сохранено, команд нет |
| `02a_2_refundfailed` | `{"RefundFinished":"Refused"}` | отказ `UnexpectedEvent`; состояние сохранено, команд нет |
| `03_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | отказ `AlreadyStarted`; состояние `Reserved` сохранено, команд нет |
| `04_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | отказ `AlreadyStarted`; состояние `Reserved` сохранено, команд нет |
| `05_start` | `{"Start":{"order":{"id":"43","price":"300","recipe":"Espresso"}}}` | отказ `AlreadyStarted`; состояние `Reserved` сохранено, команд нет |
| `06_reserved` | `{"Reserved":{"reservation_id":"7"}}` | отказ `UnexpectedEvent`; состояние `Reserved` сохранено, команд нет |
| `07_reserved` | `{"Reserved":{"reservation_id":"7"}}` | отказ `UnexpectedEvent`; состояние `Reserved` сохранено, команд нет |
| `08_reserved` | `{"Reserved":{"reservation_id":"999"}}` | отказ `UnexpectedEvent`; состояние `Reserved` сохранено, команд нет |
| `09_reservationfailed` | `"ReservationFailed"` | отказ `UnexpectedEvent`; состояние `Reserved` сохранено, команд нет |
| `10_reservationfailed` | `"ReservationFailed"` | отказ `UnexpectedEvent`; состояние `Reserved` сохранено, команд нет |
| `11_brewed` | `"Brewed"` | отказ `UnexpectedEvent`; состояние `Reserved` сохранено, команд нет |
| `12_brewed` | `"Brewed"` | отказ `UnexpectedEvent`; состояние `Reserved` сохранено, команд нет |
| `13_brewfailed` | `"BrewFailed"` | отказ `UnexpectedEvent`; состояние `Reserved` сохранено, команд нет |
| `14_brewfailed` | `"BrewFailed"` | отказ `UnexpectedEvent`; состояние `Reserved` сохранено, команд нет |
| `15_paid` | `{"Paid":{"payment_id":"13"}}` | `{"Brewing":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","reservation_id":"7"}}`; команды `[{"Brew":{"recipe":"Espresso"}}]` |
| `16_brewed` | `"Brewed"` | `{"Brewed":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","reservation_id":"7"}}`; команды `[{"Consume":{"reservation_id":"7"}}]` |
| `16_brewed_ack_consumed` | `{"ConsumeFinished":"Confirmed"}` | `{"Completed":{"order":{"id":"42","price":"250","recipe":"Espresso"}}}`; команды `[]` |



## Итог

`{"Completed":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
