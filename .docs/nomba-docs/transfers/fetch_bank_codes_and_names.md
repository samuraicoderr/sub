Transfers
Fetch bank codes and names

Open in Claude

Retrieve all supported Nigerian banks with their codes and names. Cache this response — bank codes rarely change. Use the code field as bankCode in transfer and account lookup requests.

GET

https://api.nomba.com
/
v1
/
transfers
/
banks

Try it
Fetch bank codes and names

curl --request GET \
  --url https://api.nomba.com/v1/transfers/banks \
  --header 'Authorization: Bearer <token>' \
  --header 'accountId: <accountid>'

200

202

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
        "code": "058",
        "name": "Guaranty Trust Bank"
      }
    ]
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
Contains result of all banks fetched

Show child attributes