from django.test import RequestFactory, TestCase

from src.developer_api.views import WhoAmIViewSet
from src.organizations.models import Organization, OrganizationAPIKey


class WhoAmIViewTests(TestCase):
    def setUp(self):
        self.factory = RequestFactory()
        self.organization = Organization.objects.create(
            name="WhoAmI Test Org", slug="whoami-test-org"
        )
        self.api_key, self.raw_key = OrganizationAPIKey.create_key(
            organization=self.organization,
            name="Test Key",
            environment="sandbox",
        )

    def test_whoami_returns_key_and_organization_details(self):
        request = self.factory.get(
            "/api/v1/whoami/",
            HTTP_AUTHORIZATION=f"Bearer {self.raw_key}",
        )
        response = WhoAmIViewSet.as_view({"get": "list"})(request)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["object"], "whoami")
        self.assertEqual(response.data["api_key"]["id"], str(self.api_key.id))
        self.assertEqual(response.data["api_key"]["name"], "Test Key")
        self.assertEqual(response.data["api_key"]["environment"], "sandbox")
        self.assertEqual(response.data["organization"]["id"], str(self.organization.id))
        self.assertEqual(response.data["organization"]["name"], "WhoAmI Test Org")
        self.assertIn("customers", response.data["capabilities"])

    def test_whoami_rejects_unauthenticated_requests(self):
        request = self.factory.get("/api/v1/whoami/")
        response = WhoAmIViewSet.as_view({"get": "list"})(request)

        self.assertEqual(response.status_code, 403)
