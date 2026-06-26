Accounts
Fetch sub account balance

Open in Claude

You can use this endpoint to get the balance of a sub account

GET

https://api.nomba.com
/
v1
/
accounts
/
{subAccountId}
/
balance

Try it
Fetch sub account balance

curl --request GET \
  --url https://api.nomba.com/v1/accounts/{subAccountId}/balance \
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
    "amount": "281946.0",
    "currency": "NGN",
    "timeCreated": "2026-03-08T14:56:59.000Z"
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
string<uuid>required
The sub account whose balance is to be fetched.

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
data.amount
stringrequired
Account balance

Example:
"281946.0"

​
data.currency
enum<string>required
Currency code

Available options: NGN 
Required string length: 3
Example:
"NGN"

​
data.timeCreated
string<date-time>required
Account creation timestamp

Example:
"2026-03-08T14:56:59.000Z"