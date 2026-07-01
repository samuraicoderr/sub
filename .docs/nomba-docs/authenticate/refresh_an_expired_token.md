Authenticate
Refresh an expired token

Open in Claude

You can use this endpoint to refresh an expired access_token.

POST

https://api.nomba.com
/
v1
/
auth
/
token
/
refresh

Try it
Refresh an expired token

curl --request POST \
  --url https://api.nomba.com/v1/auth/token/refresh \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --header 'accountId: <accountid>' \
  --data '
{
  "grant_type": "refresh_token",
  "refresh_token": "01h4gdx2tctxfjgacbdwrcvs5d1688473602892"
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
    "businessId": "01a10aeb-d989-460a-bbde-9842f2b4320f",
    "access_token": "eyJhbGciOiJIUzI1NiJ9.eyJHOjhmYWM4M2FjLTc2YjAtNDM1Zi1hYTM1LThkOTU3ZGQ5MjdkZCI6Ikc6OGZhYzgzYWMtNzZiMC00MzVmLWFhMzUtOGQ5NTdkZDkyN2RkIiwiUjpURUFNU19PV05FUiI6IlI6VEVBTVNfT1dORVIiLCJFbWFpbDp2aWN0b3JzaG9hZ2FAZ21haWwuY29tIjoiRW1haWw6dmljdG9yc2hvYWdhQGdtYWlsLmNvbSIsImlhdCI6MTY4MTkxODU3OSwic3ViIjoiNWUyNmNmYjAtNTI5Zi00MTdiLWI4ZDItYWJjNDcxZjRjOWRiIiwiZXhwIjoxNjgxOTIyMTc5fQ.lQOsyhR1gajKdzE9IHQEtxhQyUrArctEDZiP9pWVTFY",
    "refresh_token": "01h4gdx2tctxfjgacbdwrcvs5d1688473602892",
    "expiresAt": "2022-07-08T14:33:00Z"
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

Body
application/json
The request payload required to refresh the client's access_token

A structure representing a refresh token request.

​
grant_type
enum<string>required
The grant type of the authentication.

Available options: client_credentials, refresh_token 
Example:
"refresh_token"

​
refresh_token
stringrequired
A Base64 Encoded String used to refresh an expired access_token

Required string length: 30 - 60
Example:
"01h4gdx2tctxfjgacbdwrcvs5d1688473602892"

Response

200

application/json
Your request to refresh a token was successful.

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
A structure representing an authentication result.

Hide child attributes

​
data.businessId
stringrequired
The accountId of the merchant/business that is connecting to the Nomba system via API

Example:
"01a10aeb-d989-460a-bbde-9842f2b4320f"

​
data.access_token
stringrequired
A JWT (Json Web Token) token used to grant access to resources on the Nomba API.

Required string length: 300 - 600
Example:
"eyJhbGciOiJIUzI1NiJ9.eyJHOjhmYWM4M2FjLTc2YjAtNDM1Zi1hYTM1LThkOTU3ZGQ5MjdkZCI6Ikc6OGZhYzgzYWMtNzZiMC00MzVmLWFhMzUtOGQ5NTdkZDkyN2RkIiwiUjpURUFNU19PV05FUiI6IlI6VEVBTVNfT1dORVIiLCJFbWFpbDp2aWN0b3JzaG9hZ2FAZ21haWwuY29tIjoiRW1haWw6dmljdG9yc2hvYWdhQGdtYWlsLmNvbSIsImlhdCI6MTY4MTkxODU3OSwic3ViIjoiNWUyNmNmYjAtNTI5Zi00MTdiLWI4ZDItYWJjNDcxZjRjOWRiIiwiZXhwIjoxNjgxOTIyMTc5fQ.lQOsyhR1gajKdzE9IHQEtxhQyUrArctEDZiP9pWVTFY"

​
data.refresh_token
stringrequired
A Base64 Encoded String used to refresh an expired access_token

Required string length: 30 - 60
Example:
"01h4gdx2tctxfjgacbdwrcvs5d1688473602892"

​
data.expiresAt
stringrequired
The date and time this entity was created. This value uses Coordinated Universal Time (UTC) and ISO 8601 format – YYYY-MM-DDThh:mm:ssZ.

Example:
"2022-07-08T14:33:00Z"