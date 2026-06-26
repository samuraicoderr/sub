Charge
Request OTP to validate a user before fetching saved cards

Open in Claude

Use this endpoint to request an OTP to be sent to a user’s phone number to authenticate before retrieving the saved cards mapped to the user’s email. Use this endpoint when the Order details endpoint indicates the user already has saved cards.

POST

https://api.nomba.com
/
v1
/
checkout
/
user-card
/
saved-card
/
auth

Try it
Request OTP to validate a user before fetching saved cards

curl --request POST \
  --url https://api.nomba.com/v1/checkout/user-card/saved-card/auth \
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
Request OTP to validate a user before fetching saved cards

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