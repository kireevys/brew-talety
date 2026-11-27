# brewing/zero_brew_failed — Передача данных zero: brew_failed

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
| `04_brewfailed` | `"BrewFailed"` | `{"BrewFailed":{"order":{"id":"0","price":"0","recipe":"Espresso"},"payment_id":"0","pending":"RefundAndRelease","reservation_id":"0"}}`; команды `[{"Refund":{"payment_id":"0"}},{"Release":{"reservation_id":"0"}}]` |
| `04_brewfailed_ack_released` | `{"ReleaseFinished":"Confirmed"}` | `{"BrewFailed":{"order":{"id":"0","price":"0","recipe":"Espresso"},"payment_id":"0","pending":{"Refund":{"release":"Confirmed"}},"reservation_id":"0"}}`; команды `[]` |
| `04_brewfailed_result_refunded` | `{"RefundFinished":"Confirmed"}` | `{"Failed":{"order":{"id":"0","price":"0","recipe":"Espresso"},"reason":"BrewFailed"}}`; команды `[]` |

## Итог

`{"Failed":{"order":{"id":"0","recipe":"Espresso","price":"0"},"reason":"BrewFailed"}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
