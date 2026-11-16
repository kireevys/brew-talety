# refund_first_refund_confirmed_release_confirmed

После BrewFailed ожидаются возврат 13 и снятие резерва 7. Первый ответ (RefundFinished(Confirmed)) сохраняется, его повтор отклоняется. Второй (ReleaseFinished(Confirmed)) завершает обработку в Failed(BrewFailed). Его повтор отклоняется.
