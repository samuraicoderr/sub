Charge
Get user saved cards

Open in Claude

Use this endpoint to Get a user’s saved cards. Requires user OTP send to the user after calling /checkout/user-card/saved-card/auth

GET

https://api.nomba.com
/
v1
/
checkout
/
user-card
/
{orderReference}

Try it
Get user saved cards

curl --request GET \
  --url https://api.nomba.com/v1/checkout/user-card/{orderReference} \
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
    "tokenizedCardData": [
      {
        "tokenKey": "e890bd1a9f0d",
        "customerEmail": "email@email.com",
        "cardType": "Verve",
        "cardPan": "234818********7580",
        "tokenExpirationDate": "20/20"
      }
    ]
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
Order referene

Query Parameters
​
otp
stringrequired
otp sent to the user's mobile number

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
data.tokenizedCardData
object[]
Hide child attributes