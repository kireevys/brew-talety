# release_first_refund_confirmed_release_confirmed

После BrewFailed ожидаются возврат 13 и снятие резерва 7. Первый ответ (ReleaseFinished(Confirmed)) сохраняется, его повтор отклоняется. Второй (RefundFinished(Confirmed)) завершает обработку в Failed(BrewFailed). Его повтор отклоняется.
