Transactions
Filter sub account transactions

Open in Claude

You can use this endpoint to filter transactions on a sub account.

POST

https://api.nomba.com
/
v1
/
transactions
/
accounts
/
{subAccountId}

Try it
Filter sub account transactions

curl --request POST \
  --url https://api.nomba.com/v1/transactions/accounts/{subAccountId} \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --header 'accountId: <accountid>' \
  --data '
{
  "transactionRef": "POS-WITHDRAW-DFC05-693cd007-cd1e-4ea6-8b79-5f5c4d7a83ea",
  "status": "SUCCESS",
  "source": "pos",
  "type": "withdrawal",
  "terminalId": "2KUD4AKB",
  "rrn": "230908202632",
  "merchantTxRef": "c90d-4b25-ad0f",
  "orderReference": "693cd007-cd1e-4ea6-8b79-5f5c4d7a83ea",
  "orderId": "285e4ad2-665f-453b-8795-e854cab5757b"
}
'

200

400

401

403

404

429

500
{
  "code": "00",
  "description": "Success",
  "data": {
    "results": [
      {
        "id": "POS-WITHDRAW-DFC05-693cd007-cd1e-4ea6-8b79-5f5c4d7a83ea",
        "status": "SUCCESS",
        "amount": 4000,
        "source": "pos",
        "type": "withdrawal",
        "gatewayMessage": "SUCCESS",
        "timeCreated": "2026-03-08T19:26:34.657000Z",
        "fixedCharge": 0,
        "customerBillerId": "539983 **** **** 5118",
        "posTid": "2KUD4AKB",
        "terminalId": "2KUD4AKB",
        "providerTerminalId": "2KUD4AKB",
        "rrn": "230908202632",
        "posSerialNumber": "91230309116826",
        "posTerminalLabel": "KEB MUSA ABUBAKAR",
        "stan": "556734",
        "paymentVendorReference": "2KUD4AKB230908202632",
        "userId": "dfc05ca1-4e75-41dd-8e41-2d362d565893",
        "posRrn": "230908202632",
        "merchantTxRef": "c90d-4b25-ad0f"
      }
    ],
    "cursor": "xchbaVFsjdsbaADddd"
  }
}
Authorizations
​
Authorization
stringheaderrequired
Nomba authenticates API calls with OAuth2 HTTP bearer tokens. There are two methods of authentication; Client-Credentials method and PKCE (Proof Key for Code Exchange) method. In each of the methods, You will get an ACCESS_TOKEN. You need to use an "Authorization" HTTP header to provide your ACCESS_TOKEN. For example: Authorization: {ACCESS_TOKEN}.

Headers
​
accountId
string<uuid>required
The parent accountId of the business.

Example:
"890022ce-bae0-45c1-9b9d-ee7872e6ca27"

Path Parameters
​
subAccountId
stringrequired
The sub accountId of the business.

Query Parameters
​
limit
integer<int32>
This endpoint is paginated. limit describes the size of the page you are querying

​
cursor
string
The cursor is used to scroll to the next page. When making the first call to list all accounts, there is no need to pass in any cursor since the API has not returned any cursor back to you. Only use cursor when the API provides it

​
dateFrom
string
This starting date (UTC). Sample date: 2023-01-01T00:00:00

​
dateTo
string
This ending date (UTC). Sample date: 2024-09-30T23:59:59

Body
application/json
The request payload required to filter account transactions.

​
transactionRef
string
Transaction ID/Reference

Example:
"POS-WITHDRAW-DFC05-693cd007-cd1e-4ea6-8b79-5f5c4d7a83ea"

​
status
enum<string>
Transaction status

Available options: NEW, PENDING_PAYMENT, PAYMENT_SUCCESSFUL, PAYMENT_FAILED, PENDING_BILLING, SUCCESS, REFUND 
Example:
"SUCCESS"

​
source
enum<string>
Transaction source

Available options: api, pos, web, android_app, ios_app 
Example:
"pos"

​
type
enum<string>
Transaction type

Available options: withdrawal, purchase, transfer, p2p, online_checkout, qrt_credit, qrt_debit 
Example:
"withdrawal"

​
terminalId
string
Terminal ID

Example:
"2KUD4AKB"

​
rrn
string
RRN (Retrieval Reference Number)

Example:
"230908202632"

​
merchantTxRef
string
Merchant transaction reference

Example:
"c90d-4b25-ad0f"

​
orderReference
string
Online checkout order reference

Example:
"693cd007-cd1e-4ea6-8b79-5f5c4d7a83ea"

​
orderId
string
Online checkout order id

Example:
"285e4ad2-665f-453b-8795-e854cab5757b"

Response

200

application/json
OK - your request was successful.

​
code
stringrequired
Response Code

Example:
"00"

​
description
stringrequired
Response description

Example:
"Success"

​
data
objectrequired
Hide child attributes

​
data.results
object[]
Contains list of transactions

Show child attributes

​
data.cursor
string
Cursor for pagination. It will be empty if there is no more page to scroll to

Example:
"xchbaVFsjdsbaADddd"