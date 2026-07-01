Accounts
Fetch terminals assigned to a sub account

Open in Claude

You can use this endpoint to fetch terminals linked to a sub account.

GET

https://api.nomba.com
/
v1
/
accounts
/
{accountId}
/
terminals

Try it
Fetch terminals assigned to a sub account

curl --request GET \
  --url https://api.nomba.com/v1/accounts/{accountId}/terminals \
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
        "terminalId": "201124LM",
        "serialNumber": "55555555",
        "accountId": "01a10aeb-d989-460a-bbde-9842f2b4320f",
        "parentAccountId": "",
        "merchantName": "trident and rees",
        "terminalLabel": "Testing",
        "createdAt": "2020-09-23T10:21:48.789Z",
        "updatedAt": "2023-09-04T15:23:55.173Z"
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

Path Parameters
​
accountId
string<uuid>required
The sub accountId of the business.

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
terminalId
string
Terminal ID

​
serialNumber
string
Terminal ID

​
terminalLabel
string
Terminal Label

​
merchantName
string
Merchant Name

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
Contains list of terminals

Show child attributes

​
data.cursor
string
Cursor for pagination. It will be empty if there is no more page to scroll to

Example:
"xchbaVFsjdsbaADddd"