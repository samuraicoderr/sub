Fetch checkout Flash account number for transfer payment

Open in Claude

Use this endpoint to Get a flash account number which the customer can use to make a transfer payment.

GET

https://api.nomba.com
/
v1
/
checkout
/
get-checkout-kta
/
{orderReference}

Try it
Fetch checkout Flash account number for transfer payment

curl --request GET \
  --url https://api.nomba.com/v1/checkout/get-checkout-kta/{orderReference} \
  --header 'Authorization: Bearer <token>'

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
    "accountNumber": "5678576432",
    "accountName": "Femi Fash",
    "bankName": "Nombank Mfb"
  }
}
Authorizations
​
Authorization
stringheaderrequired
Nomba authenticates API calls with OAuth2 HTTP bearer tokens. There are two methods of authentication; Client-Credentials method and PKCE (Proof Key for Code Exchange) method. In each of the methods, You will get an ACCESS_TOKEN. You need to use an "Authorization" HTTP header to provide your ACCESS_TOKEN. For example: Authorization: {ACCESS_TOKEN}.

Path Parameters
​
orderReference
stringrequired
Order reference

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
data.accountNumber
stringrequired
true is the transaction was successful

Example:
"5678576432"

​
data.accountName
stringrequired
account name

Example:
"Femi Fash"

​
data.bankName
stringrequired
Bank name

Example:
"Nombank Mfb"