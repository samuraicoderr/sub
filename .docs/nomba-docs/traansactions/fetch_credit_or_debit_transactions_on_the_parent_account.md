Transactions
Fetch credit/debit transactions on the parent account

Open in Claude

You can use this endpoint to fetch credit/debit transactions on the parent account.

GET

https://api.nomba.com
/
v1
/
transactions
/
bank

Try it
Fetch credit/debit transactions on the parent account

curl --request GET \
  --url https://api.nomba.com/v1/transactions/bank \
  --header 'Authorization: Bearer <token>' \
  --header 'accountId: <accountid>'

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
        "amount": 7000,
        "currency": "NGN",
        "meta": {
          "billerId": "API_FCIR5UQFMYS",
          "terminalActionId": "",
          "productId": "p2p",
          "fee": 0,
          "type": "p2p",
          "transactionId": "API-P2P-84026-d8a4d658-6747-418d-a7e2-37bc6290310d",
          "rrn": "",
          "parentAccountId": "01a10aeb-d989-460a-bbde-9842f2b4320f",
          "terminalLabel": "",
          "accountId": "890022ce-bae0-45c1-9b9d-ee7872e6ca27",
          "merchantTxRef": "",
          "transactionAmount": 7000,
          "mCollectionsId": ""
        },
        "status": "SUCCESS",
        "timeUpdated": "2023-09-08T19:05:21.000Z",
        "walletBalance": 285951,
        "transactionType": "DEBIT"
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
Contains list of credit/debit transactions

Show child attributes

​
data.cursor
string
Cursor for pagination. It will be empty if there is no more page to scroll to

Example:
"xchbaVFsjdsbaADddd"