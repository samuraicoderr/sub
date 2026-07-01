Charge
Fetch checkout transaction details

Open in Claude

Use this endpoint to fetch the checkout transaction details and get the status of the transaction after OTP is submitted or transfer is made

POST

https://api.nomba.com
/
v1
/
checkout
/
confirm-transaction-receipt

Try it
Fetch checkout transaction details

curl --request POST \
  --url https://api.nomba.com/v1/checkout/confirm-transaction-receipt \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '
{
  "orderReference": "c4307d58-2513-41d8-b7f7-dfecd5f9fdbe"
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
    "status": "true",
    "message": "success",
    "order": {
      "orderId": "56e03654-0c32-4d3e-bbd6-a9df22994a12",
      "orderReference": "90e81e8a-bc14-4ebf-89c0-57da752cca58",
      "customerId": "762878332454",
      "accountId": "56e03654-0c32-4d3e-bbd6-a9df22994a12",
      "callbackUrl": "https://ip:port/merchant.com/callback",
      "customerEmail": "abcde@gmail.com",
      "amount": "10000.00",
      "currency": "NGN",
      "businessName": "Merchant Ltd",
      "businessEmail": "abcde@gmail.com",
      "businessLogo": "https://ip:port/merchant.com/logo"
    }
  }
}
Authorizations
​
Authorization
stringheaderrequired
Nomba authenticates API calls with OAuth2 HTTP bearer tokens. There are two methods of authentication; Client-Credentials method and PKCE (Proof Key for Code Exchange) method. In each of the methods, You will get an ACCESS_TOKEN. You need to use an "Authorization" HTTP header to provide your ACCESS_TOKEN. For example: Authorization: {ACCESS_TOKEN}.

Body
application/json
Fetch checkout transaction details

​
orderReference
stringrequired
order reference

Example:
"c4307d58-2513-41d8-b7f7-dfecd5f9fdbe"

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
data.status
booleanrequired
true is the transaction was successful

Example:
"true"

​
data.message
stringrequired
details response message

Example:
"success"

​
data.order
object
Show child attributes