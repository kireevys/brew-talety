# brewing/zero_completed — Передача данных zero: completed

## Бизнес-правило

Идентификаторы u64 и денежные значения в рублях переносятся без арифметики и без валидации диапазона бизнес-значений. Charge использует id и price заказа; Consume/Release — id принятого резерва; Refund — id принятой оплаты; рецепт Espresso сохраняется. Проверка не утверждает бизнес-допустимость нулевой цены или идентификатора.

Источник ожиданий: [контракт README](../../../../../../README.md), `OrderMachine::transition`; ожидания заданы до генерации снапшота.

## Предусловия и данные

Денежные поля `price` и `amount` — точные десятичные строки в рублях; идентификаторы — десятичные строки в диапазоне u64.

Начальное состояние — `Uninitialized`; все промежуточные состояния получены событиями, не подставлены напрямую. Заказ `{"id":"0","recipe":"Espresso","price":"0"}`, reservation_id=`0`, payment_id=`0`. Полные данные каждого входа приведены ниже; для отвергнутого входа payload не заменяет сохранённые данные.

## Шаги и ожидания

| Шаг | Вход | Ожидаемый результат |
| --- | --- | --- |
| `01_start` | `{"Start":{"order":{"id":"0","recipe":"Espresso","price":"0"}}}` | `{"Reserving":{"order":{"id":"0","price":"0","recipe":"Espresso"}}}`; команды `[{"Reserve":{"recipe":"Espresso"}}]` |
| `02_reserved` | `{"Reserved":{"reservation_id":"0"}}` | `{"Reserved":{"order":{"id":"0","price":"0","recipe":"Espresso"},"reservation_id":"0"}}`; команды `[{"Charge":{"order_id":"0","amount":"0"}}]` |
| `03_paid` | `{"Paid":{"payment_id":"0"}}` | `{"Brewing":{"order":{"id":"0","price":"0","recipe":"Espresso"},"payment_id":"0","reservation_id":"0"}}`; команды `[{"Brew":{"recipe":"Espresso"}}]` |
| `04_brewed` | `"Brewed"` | `{"Brewed":{"order":{"id":"0","price":"0","recipe":"Espresso"},"payment_id":"0","reservation_id":"0"}}`; команды `[{"Consume":{"reservation_id":"0"}}]` |
| `04_brewed_ack_consumed` | `{"ConsumeFinished":"Confirmed"}` | `{"Completed":{"order":{"id":"0","price":"0","recipe":"Espresso"}}}`; команды `[]` |

## Итог

`{"Completed":{"order":{"id":"0","recipe":"Espresso","price":"0"}}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
