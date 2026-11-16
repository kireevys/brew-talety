# release_first_refund_refused_release_confirmed

После BrewFailed ожидаются возврат 13 и снятие резерва 7. Первый ответ (ReleaseFinished(Confirmed)) сохраняется, его повтор отклоняется. Второй (RefundFinished(Refused)) завершает обработку в RequireMeatEngine с результатами обеих операций и одним вызовом человека. Его повтор отклоняется.
