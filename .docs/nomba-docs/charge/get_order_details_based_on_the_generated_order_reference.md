Charge
Get Order details based on the generated Order reference

Open in Claude

Use this endpoint to fetch a single checkout order, using the order reference that was returned when the Order was created

GET

https://api.nomba.com
/
v1
/
checkout
/
order
/
{orderReference}

Try it
Get Order details based on the generated Order reference

curl --request GET \
  --url https://api.nomba.com/v1/checkout/order/{orderReference} \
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
    },
    "hasSavedCards": "true",
    "base64EncodedRsaPublicKey": "5844858382"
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
data.order
object
Show child attributes

​
data.hasSavedCards
boolean
true if the user has saved cards

Example:
"true"

​
data.base64EncodedRsaPublicKey
string
Base64 encoded RSA public key, returned if data encryption is enabled to submit the card details, else an empty string

Example:
"5844858382"