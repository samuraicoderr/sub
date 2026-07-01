Direct Debits
Get Mandate Status

Open in Claude

Fetches the status of a specific mandate by mandateId.

GET

https://api.nomba.com
/
v1
/
direct-debits
/
status?mandateId=
{mandateId}

Try it
Get Mandate Status

curl --request GET \
  --url 'https://api.nomba.com/v1/direct-debits/status?mandateId={mandateId}' \
  --header 'Authorization: Bearer <token>' \
  --header 'accountId: <accountid>'

200
{
  "code": "00",
  "description": "SUCCESS",
  "data": {
    "customerAccountName": "Kolapo Ojo",
    "mandateId": "c93e1e1b-85f5-461e-8b9b-74ee091d4aa4",
    "customerAccountNumber": "80793414434",
    "mandateStatus": "Active",
    "rejectionComment": "Expired e-mandate",
    "mandateAdviceStatus": "Advise not sent"
  },
  "message": "SUCCESS",
  "status": true
}
Authorizations
​
Authorization
stringheaderrequired
Nomba authenticates API calls with OAuth2 HTTP bearer tokens. There are two methods of authentication; Client-Credentials method and PKCE (Proof Key for Code Exchange) method. In each of the methods, You will get an ACCESS_TOKEN. You need to use an "Authorization" HTTP header to provide your ACCESS_TOKEN. For example: Authorization: {ACCESS_TOKEN}.

Headers
​
accountId
stringrequired
The vendor account ID

Query Parameters
​
mandateId
stringrequired
Unique identifier of the mandate

Response

200

application/json
Mandate status fetched successfully

​
code
stringrequired
Example:
"00"

​
description
stringrequired
Example:
"SUCCESS"

​
data
objectrequired
Show child attributes

​
message
stringrequired
Example:
"SUCCESS"

​
status
booleanrequired
Example:
true