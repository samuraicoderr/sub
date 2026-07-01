Charge
Submit user OTP

Open in Claude

Use this endpoint to submit the user OTP send to the user’s mobile number. This will result in the user’s card being saved for later use.

POST

https://api.nomba.com
/
v1
/
checkout
/
user-card

Try it
Submit user OTP

curl --request POST \
  --url https://api.nomba.com/v1/checkout/user-card \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '
{
  "orderReference": "c4307d58-2513-41d8-b7f7-dfecd5f9fdbe",
  "phoneNumber": "08012345678",
  "otp": "1234"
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
    "success": "true",
    "message": "success"
  }
}
Authorizations
​
Authorization
stringheaderrequired
Nomba authenticates API calls with OAuth2 HTTP bearer tokens. There are two methods of authentication; Client-Credentials method and PKCE (Proof Key for Code Exchange) method. In each of the methods, You will get an ACCESS_TOKEN. You need to use an "Authorization" HTTP header to provide your ACCESS_TOKEN. For example: Authorization: {ACCESS_TOKEN}.

Body
application/json
Submit User OTP

​
orderReference
stringrequired
order reference

Example:
"c4307d58-2513-41d8-b7f7-dfecd5f9fdbe"

​
phoneNumber
stringrequired
customer's phone number

Example:
"08012345678"

​
otp
stringrequired
otp send to the customer's mobile phone

Example:
"1234"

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
data.success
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