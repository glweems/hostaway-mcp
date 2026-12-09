# Hostaway API endpoints

Generated from `hostaway-endpoints.json` (140 endpoints, docs retrieved 2026-12-09). ⚠ = uncertain entry, see JSON `uncertain`.

Read: 78 · Write: 60 · Auth: 2 · Uncertain: 20 · Deprecated: 3

## Authentication

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| POST | `/v1/accessTokens` | Issue access token | auth | `issueAccessToken` |
| DELETE | `/v1/accessTokens` | Revoke Authentication Token | auth | `revokeAuthenticationToken` |

## Listings

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/listings` | Retrieve a listings list | read | `retrieveAListingsList` |
| GET | `/v1/listings/{listingId}` | Retrieve a listing | read | `retrieveAListing` |
| POST | `/v1/listings` | Create a listing | write | `createAListing` |
| PUT | `/v1/listings/{listingId}` | Update a listing | write | `updateAListing` |
| DELETE | `/v1/listings/{listingId}` | Delete a listing | write | `deleteAListing` |
| POST | `/v1/listings/{listingId}/images` | Add listing images | write | `addListingImages` |
| POST | `/v1/listings/{listingId}/export/airbnb` | Export listing to airbnb | write | `exportListingToAirbnb` |
| GET | `/v1/listingFeeSettings/{listingId}` | List Listing Fee Settings | read | `listListingFeeSettings` |
| POST | `/v1/listingFeeSettings/{listingId}` | Add Listing Fee Settings | write | `addListingFeeSettings` |
| PUT | `/v1/listingFeeSettings/{listingId}` | Update Listing Fee Settings ⚠ | write | `updateListingFeeSettings` |
| DELETE | `/v1/listingFeeSettings/{listingFeeSettingId}` | Delete Listing Fee Settings | write | `deleteListingFeeSettings` |
| GET | `/v1/listingAgreement/{listingId}` | Get Listing Agreement | read | `getListingAgreement` |
| POST | `/v1/listingAgreement/{listingId}` | Add Listing Agreement | write | `addListingAgreement` |
| PUT | `/v1/listingAgreement/{listingId}` | Update Listing Agreement | write | `updateListingAgreement` |
| DELETE | `/v1/listingAgreement/{listingId}` | Delete Listing Agreement ⚠ | write | `deleteListingAgreement` |
| POST | `/v1/listingAgreement/duplicate` | Duplicate Listing Agreement | write | `duplicateListingAgreement` |
| GET | `/v1/listing/pricingSettings/{listingId}` | Get Listing Price Settings | read | `getListingPriceSettings` |
| PUT | `/v1/listing/pricingSettings/{listingId}` | Update Listing Price Settings | write | `updateListingPriceSettings` |

## ListingUnits

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/listingUnits/{listingMapId}` | Retrieve a listingUnits list for the listingMap | read | `retrieveAListingunitsListForTheListingmap` |

## Cancellation policies

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/cancellationPolicies` | Retrieve cancellation policies | read | `retrieveCancellationPolicies` |
| GET | `/v1/cancellationPolicies/airbnb` | Retrieve Airbnb cancellation policies | read | `retrieveAirbnbCancellationPolicies` |
| GET | `/v1/cancellationPolicies/booking` | Retrieve Booking.com cancellation policies | read | `retrieveBookingcomCancellationPolicies` |
| GET | `/v1/cancellationPolicies/marriott` | Retrieve Marriott cancellation policies | read | `retrieveMarriottCancellationPolicies` |
| GET | `/v1/cancellationPolicies/vrbo` | Retrieve VRBO cancellation policies | read | `retrieveVrboCancellationPolicies` |
| POST | `/v1/cancellationPolicies` | Create cancellation policy | write | `createCancellationPolicy` |
| GET | `/v1/cancellationPolicies/{cancellationPolicyId}` | Read cancellation policy ⚠ | read | `readCancellationPolicy` |
| PUT | `/v1/cancellationPolicies/{cancellationPolicyId}` | Update cancellation policy ⚠ | write | `updateCancellationPolicy` |
| DELETE | `/v1/cancellationPolicies/{cancellationPolicyId}` | Delete cancellation policy ⚠ | write | `deleteCancellationPolicy` |

## Reservations

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/reservations` | Retrieve a reservations list | read | `retrieveAReservationsList` |
| GET | `/v1/reservations/{reservationId}` | Retrieve a reservation | read | `retrieveAReservation` |
| GET | `/v1/reservations/{reservationId}/logs` | Retrieve reservation logs | read | `retrieveReservationLogs` |
| POST | `/v1/reservations` | Create a reservation | write | `createAReservation` |
| POST | `/v1/reservations` | Create a reservation with credit card validation (variant of Create a reservation) | write | `createAReservationWithCreditCardValidation` |
| POST | `/v1/reservations` | Create a reservation with price details (variant of Create a reservation) | write | `createAReservationWithPriceDetails` |
| PUT | `/v1/reservations/{reservationId}` | Update a reservation | write | `updateAReservation` |
| PUT | `/v1/reservations/{reservationId}/statuses/cancelled` | Cancel a reservation | write | `cancelAReservation` |
| DELETE | `/v1/reservations/{reservationId}/statuses/cancelledDueToInvalidCreditCard` | Cancel a booking.com reservation due to an invalid credit card after reporting about that ⚠ | write | `cancelABookingcomReservationDueToAnInvalidCreditCardAfterReportingAboutThat` |
| PUT | `/v1/reservations/{reservationId}/statuses/noShow` | Report a no-show | write | `reportANoShow` |
| DELETE | `/v1/reservations/{reservationId}` | Delete a reservation | write | `deleteAReservation` |

## Reservation price calculation

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| POST | `/v1/listings/{listingId}/calendar/priceDetails` | Calculate reservation price | read | `calculateReservationPrice` |
| POST | `/v1/listings/{listingId}/calendar/priceDetails` | Calculate reservation price with extras (variant of Calculate reservation price) | read | `calculateReservationPriceWithExtras` |
| POST | `/v1/listings/{listingId}/calendar/priceDetails` | Set manual value for price component (variant of Calculate reservation price) | read | `setManualValueForPriceComponent` |
| PUT | `/v1/reservations/{reservationId}` | Update reservation with price components ⚠ (variant of Update a reservation) | write | `updateReservationWithPriceComponents` |
| PUT | `/v1/reservations/{reservationId}` | Delete finance field components ⚠ (variant of Update a reservation) | write | `deleteFinanceFieldComponents` |

## Finance fields

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/financeField/{reservationId}` | Retrieve finance fields | read | `retrieveFinanceFields` |
| PUT | `/v1/financeField/{reservationId}/{financeFieldId}` | Update finance field | write | `updateFinanceField` |

## Reservation Payment Cards

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| POST | `/v1/paymentCards/{reservationId}` | Add credit card ⚠ | write | `addCreditCard` |
| POST | `/v1/paymentCards/{reservationId}/addPaymentMethodId` | Add payment method ID ⚠ | write | `addPaymentMethodId` |
| PUT | `/v1/paymentCards/{reservationId}/defaultPaymentMethod/{paymentCardId}` | Set default payment card ⚠ | write | `setDefaultPaymentCard` |
| PUT | `/v1/paymentCards/{reservationId}/reportInvalidCard` | Report an invalid payment card for booking.com ⚠ | write | `reportAnInvalidPaymentCardForBookingcom` |

## Reservation Payment Methods

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/reservations/paymentMethods` | Retrieve reservations payment methods | read | `retrieveReservationsPaymentMethods` |

## Reservation Rental agreement

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/reservations/{reservationId}/rentalAgreement` | Retrieve a reservation rental agreement | read | `retrieveAReservationRentalAgreement` |

## Reservation message templates

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/reservations/{reservationId}/messageTemplates` | Retrieve a message templates list for the conversation with filled placeholders | read | `retrieveAMessageTemplatesListForTheConversationWithFilledPlaceholders` |
| GET | `/v1/reservations/{reservationId}/messageTemplates/{messageTemplateId}` | Retrieve a message template for the conversation with filled placeholders | read | `retrieveAMessageTemplateForTheConversationWithFilledPlaceholders` |

## Calendar

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/listings/{listingId}/calendar` | Retrieve a calendar | read | `retrieveACalendar` |
| PUT | `/v1/listings/{listingId}/calendar` | Update the calendar | write | `updateTheCalendar` |
| PUT | `/v1/listings/{listingId}/calendar` | Update the calendar of multi unit listing (variant of Update the calendar) | write | `updateTheCalendarOfMultiUnitListing` |
| PUT | `/v1/listings/{listingId}/calendarIntervals` | Batch calendar update | write | `batchCalendarUpdate` |

## Conversations

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/conversations` | Retrieve a conversations list | read | `retrieveAConversationsList` |
| GET | `/v1/reservations/{reservationId}/conversations` | Retrieve a conversations list for the reservation | read | `retrieveAConversationsListForTheReservation` |
| GET | `/v1/conversations/{conversationId}` | Retrieve a conversation object | read | `retrieveAConversationObject` |
| GET | `/v1/conversations/{conversationId}/messages` | Retrieve conversation messages list | read | `retrieveConversationMessagesList` |
| GET | `/v1/conversations/{conversationId}/messages/{conversationMessageId}` | Retrieve conversation message | read | `retrieveConversationMessage` |
| POST | `/v1/conversations/{conversationId}/messages` | Send conversation message | write | `sendConversationMessage` |

## Message templates

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/messageTemplates` | Retrieve a message templates list | read | `retrieveAMessageTemplatesList` |
| GET | `/v1/messageTemplates/{messageTemplateId}` | Retrieve a message template | read | `retrieveAMessageTemplate` |

## Amenities

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/amenities` | Retrieve an amenities list | read | `retrieveAnAmenitiesList` |

## Bed types

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/bedTypes` | Retrieve a bed types list | read | `retrieveABedTypesList` |

## Property Types

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/propertyTypes` | Retrieve a property types list | read | `retrieveAPropertyTypesList` |

## Reservation webhook logs

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/reservationWebhooklogs` | Retrieve a webhook log list | read | `retrieveAWebhookLogList` |

## Unified webhook logs

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/unifiedWebhookLogs` | Retrieve a unified webhook log list ⚠ | read | `retrieveAUnifiedWebhookLogList` |

## ConversationMessage webhook logs

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/conversationMessageWebhooklogs` | Retrieve a ConversationMessage webhook log list | read | `retrieveAConversationmessageWebhookLogList` |

## Custom reservation field (deprecated, use new custom field endpoints instead)

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/reservations/customFields` | Retrieve custom reservation fields (deprecated) | read | `retrieveCustomReservationFieldsDeprecated` |

## Custom field (new)

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/customFields` | Retrieve custom fields ⚠ | read | `retrieveCustomFields` |
| POST | `/v1/customFields` | Create a custom field ⚠ | write | `createACustomField` |
| PUT | `/v1/customFields/{customFieldId}` | Update a custom field ⚠ | write | `updateACustomField` |
| DELETE | `/v1/customFields/{customFieldId}` | Delete a custom field ⚠ | write | `deleteACustomField` |

## Common information endpoints

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/countries` | Country codes and countries list | read | `countryCodesAndCountriesList` |
| GET | `/v1/currencies` | Currency codes and currencies list | read | `currencyCodesAndCurrenciesList` |
| GET | `/v1/languages` | Language codes and languages list | read | `languageCodesAndLanguagesList` |
| GET | `/v1/timezones` | Timezones list | read | `timezonesList` |

## Stripe

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/stripe/publishableKey` | Retrieve Stripe publishable API key (deprecated) (deprecated) | read | `retrieveStripePublishableApiKeyDeprecated` |
| GET | `/v1/stripe/publishableKey/{listingMapId}` | Retrieve Stripe publishable API key | read | `retrieveStripePublishableApiKey` |
| POST | `/v1/stripe/createSetupIntent` | Create stripe setup intent (deprecated) (deprecated) | write | `createStripeSetupIntentDeprecated` |
| POST | `/v1/stripe/createSetupIntent/{listingMapId}` | Create stripe setup intent | write | `createStripeSetupIntent` |

## Financial Reporting

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/financeStandardField/reservation/{reservationId}` | Finance Standard Fields | read | `financeStandardFields` |
| GET | `/v1/financeCalculatedField/reservation/{reservationId}` | Finance Calculated Fields | read | `financeCalculatedFields` |
| GET | `/v1/financeCustomFormula` | Finance Custom Formulas | read | `financeCustomFormulas` |
| POST | `/v1/finance/report/standard` | Finance Standard Report | read | `financeStandardReport` |
| POST | `/v1/finance/report/consolidated` | Finance Consolidated Report | read | `financeConsolidatedReport` |
| POST | `/v1/finance/report/calculated` | Finance Calculated Report | read | `financeCalculatedReport` |
| POST | `/v1/finance/report/listingFinancials` | Listing Financials Report | read | `listingFinancialsReport` |

## Tax Settings

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/accountTaxSettings` | Account Tax Settings | read | `accountTaxSettings` |
| GET | `/v1/listingTaxSettings/{listingId}` | Listing Tax Settings | read | `listingTaxSettings` |

## Owner Statement

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/ownerStatements` | Get Owner Statements list | read | `getOwnerStatementsList` |
| GET | `/v1/ownerStatement/{ownerStatementId}` | Get Owner Statement by id | read | `getOwnerStatementById` |

## Expenses&Extras

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/expenses` | Get Expenses&Extras list | read | `getExpensesAndExtrasList` |
| GET | `/v1/expenses/{expenseId}` | Get Expenses&Extras by ID ⚠ | read | `getExpensesAndExtrasById` |
| POST | `/v1/expenses` | Create Expenses&Extras | write | `createExpensesAndExtras` |
| DELETE | `/v1/expenses/{expenseId}` | Delete Expenses&Extras by ID ⚠ | write | `deleteExpensesAndExtrasById` |
| PUT | `/v1/expenses/{expenseId}` | Update Expenses&Extras by ID ⚠ | write | `updateExpensesAndExtrasById` |

## Review

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/reviews` | Get reviews list | read | `getReviewsList` |
| GET | `/v1/reviews/{reviewId}` | Get review | read | `getReview` |
| POST | `/v1/reviews/{reviewId}/respond` | Respond to a review | write | `respondToAReview` |

## User

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/users` | Get Users list | read | `getUsersList` |
| GET | `/v1/user/{userId}` | Get User by ID | read | `getUserById` |

## Group

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/userGroups` | Get Groups list | read | `getGroupsList` |

## Guest payment

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/guestPayments/charges` | Get guest charges list | read | `getGuestChargesList` |
| GET | `/v1/guestPayments/charges/{guestChargeId}` | Get charge object | read | `getChargeObject` |
| POST | `/v1/guestPayments/charges/{reservationId}` | Create offline charge | write | `createOfflineCharge` |
| PUT | `/v1/guestPayments/charges/{reservationId}/{chargeId}` | Update offline charge | write | `updateOfflineCharge` |
| POST | `/v1/guestPayments/charges/{reservationId}/{chargeId}/refund` | Refund offline charge | write | `refundOfflineCharge` |
| GET | `/v1/guestPayments/autoPayment` | Get auto-payment rules | read | `getAutoPaymentRules` |

## Coupons

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/coupons` | Retrieve a coupons list | read | `retrieveACouponsList` |
| POST | `/v1/reservationCoupons` | Create reservation coupon object | write | `createReservationCouponObject` |
| GET | `/v1/reservationCoupons` | Retrieve a reservation coupons list | read | `retrieveAReservationCouponsList` |

## Webhooks

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/webhooks/reservations` | Get reservation webhooks list | read | `getReservationWebhooksList` |
| GET | `/v1/webhooks/reservations/{webhookId}` | Retrieve a reservation webhook | read | `retrieveAReservationWebhook` |
| POST | `/v1/webhooks/reservations` | Create a reservation webhook | write | `createAReservationWebhook` |
| PUT | `/v1/webhooks/reservations/{webhookId}` | Update a reservation webhook | write | `updateAReservationWebhook` |
| DELETE | `/v1/webhooks/reservations/{webhookId}` | Delete a reservation webhook | write | `deleteAReservationWebhook` |
| GET | `/v1/webhooks/conversationMessages` | Get conversation message webhooks list | read | `getConversationMessageWebhooksList` |
| GET | `/v1/webhooks/conversationMessages/{webhookId}` | Retrieve a conversation message webhook | read | `retrieveAConversationMessageWebhook` |
| POST | `/v1/webhooks/conversationMessages` | Create a conversation message webhook | write | `createAConversationMessageWebhook` |
| PUT | `/v1/webhooks/conversationMessages/{webhookId}` | Update a conversation message webhook | write | `updateAConversationMessageWebhook` |
| DELETE | `/v1/webhooks/conversationMessages/{webhookId}` | Delete a conversation message webhook | write | `deleteAConversationMessageWebhook` |
| GET | `/v1/webhooks/unifiedWebhooks` | Get a list of unified webhooks | read | `getAListOfUnifiedWebhooks` |
| POST | `/v1/webhooks/unifiedWebhooks` | Create a unified webhook | write | `createAUnifiedWebhook` |
| GET | `/v1/webhooks/unifiedWebhooks/{webhookId}` | Read unified webhook | read | `readUnifiedWebhook` |
| PUT | `/v1/webhooks/unifiedWebhooks/{unifiedWebhookId}` | Update a unified webhook | write | `updateAUnifiedWebhook` |
| DELETE | `/v1/webhooks/unifiedWebhooks/{webhookId}` | Delete unified webhook | write | `deleteUnifiedWebhook` |

## Seasonal rules

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/seasonalRules` | Retrieve seasonal rules | read | `retrieveSeasonalRules` |
| GET | `/v1/seasonalRules/intervals` | Retrieve seasonal rules intervals | read | `retrieveSeasonalRulesIntervals` |

## Tasks

| Method | Path | Name | Access | Tool id |
|---|---|---|---|---|
| GET | `/v1/tasks` | Retrieve tasks | read | `retrieveTasks` |
| GET | `/v1/tasks/{taskId}` | Retrieve task | read | `retrieveTask` |
| POST | `/v1/tasks` | Create task | write | `createTask` |
| PUT | `/v1/tasks/{taskId}` | Update task | write | `updateTask` |
| DELETE | `/v1/tasks/{taskId}` | Delete task | write | `deleteTask` |

## Uncertain entries

- `updateListingFeeSettings` (PUT /v1/listingFeeSettings/{listingId}): curl example uses PUT /v1/listingFeeSettings/{listingId}/{id} (two ids); HTTP line shows only {listingId}
- `deleteListingAgreement` (DELETE /v1/listingAgreement/{listingId}): docs HTTP line says DELETE /v1/listingFeeSettings/{id} (looks like a copy-paste error); curl example uses DELETE /v1/listingAgreement/{listingId}
- `readCancellationPolicy` (GET /v1/cancellationPolicies/{cancellationPolicyId}): path param name guessed from example id
- `updateCancellationPolicy` (PUT /v1/cancellationPolicies/{cancellationPolicyId}): path param name guessed from example id
- `deleteCancellationPolicy` (DELETE /v1/cancellationPolicies/{cancellationPolicyId}): method/path taken from curl example, no explicit HTTP line in docs
- `deleteCancellationPolicy` (DELETE /v1/cancellationPolicies/{cancellationPolicyId}): path param name guessed from example id
- `cancelABookingcomReservationDueToAnInvalidCreditCardAfterReportingAboutThat` (DELETE /v1/reservations/{reservationId}/statuses/cancelledDueToInvalidCreditCard): path param name guessed from example id
- `updateReservationWithPriceComponents` (PUT /v1/reservations/{reservationId}): method/path taken from curl example, no explicit HTTP line in docs
- `updateReservationWithPriceComponents` (PUT /v1/reservations/{reservationId}): path param name guessed from example id
- `deleteFinanceFieldComponents` (PUT /v1/reservations/{reservationId}): method/path taken from curl example, no explicit HTTP line in docs
- `deleteFinanceFieldComponents` (PUT /v1/reservations/{reservationId}): path param name guessed from example id
- `addCreditCard` (POST /v1/paymentCards/{reservationId}): path param name guessed from example id
- `addCreditCard` (POST /v1/paymentCards/{reservationId}): path param names guessed; docs show only numeric example ids
- `addPaymentMethodId` (POST /v1/paymentCards/{reservationId}/addPaymentMethodId): path param name guessed from example id
- `addPaymentMethodId` (POST /v1/paymentCards/{reservationId}/addPaymentMethodId): path param names guessed; docs show only numeric example ids
- `setDefaultPaymentCard` (PUT /v1/paymentCards/{reservationId}/defaultPaymentMethod/{paymentCardId}): path param name guessed from example id
- `setDefaultPaymentCard` (PUT /v1/paymentCards/{reservationId}/defaultPaymentMethod/{paymentCardId}): path param names guessed; docs show only numeric example ids
- `reportAnInvalidPaymentCardForBookingcom` (PUT /v1/paymentCards/{reservationId}/reportInvalidCard): path param name guessed from example id
- `reportAnInvalidPaymentCardForBookingcom` (PUT /v1/paymentCards/{reservationId}/reportInvalidCard): path param names guessed; docs show only numeric example ids
- `retrieveAUnifiedWebhookLogList` (GET /v1/unifiedWebhookLogs): docs HTTP line says /v1/unifiedWebhookId; curl example uses /v1/unifiedWebhookLogs (chosen)
- `retrieveCustomFields` (GET /v1/customFields): docs HTTP line says /v1/reservations/customFields (same as deprecated endpoint); curl example uses /v1/customFields (chosen)
- `createACustomField` (POST /v1/customFields): method/path taken from curl example, no explicit HTTP line in docs
- `updateACustomField` (PUT /v1/customFields/{customFieldId}): method/path taken from curl example, no explicit HTTP line in docs
- `updateACustomField` (PUT /v1/customFields/{customFieldId}): path param name guessed from example id
- `deleteACustomField` (DELETE /v1/customFields/{customFieldId}): method/path taken from curl example, no explicit HTTP line in docs
- `deleteACustomField` (DELETE /v1/customFields/{customFieldId}): path param name guessed from example id
- `getExpensesAndExtrasById` (GET /v1/expenses/{expenseId}): path param name guessed from example id
- `deleteExpensesAndExtrasById` (DELETE /v1/expenses/{expenseId}): path param name guessed from example id
- `updateExpensesAndExtrasById` (PUT /v1/expenses/{expenseId}): path param name guessed from example id
