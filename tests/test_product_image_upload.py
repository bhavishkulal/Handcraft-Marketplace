import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from backend import main


class ProductImageUploadTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(main.app)

    def test_upload_returns_public_supabase_url(self):
        image_data = b"\x89PNG\r\n\x1a\n" + b"test-image"
        upload = AsyncMock(return_value=SimpleNamespace(status_code=201, text=""))

        with (
            patch.object(main, "SUPABASE_URL", "https://example.supabase.co"),
            patch.object(main, "SUPABASE_SERVICE_ROLE_KEY", "test-secret"),
            patch("backend.main.httpx.AsyncClient.post", upload),
        ):
            response = self.client.post(
                "/api/product-images",
                content=image_data,
                headers={"Content-Type": "image/png"},
            )

        self.assertEqual(response.status_code, 200)
        public_url = response.json()["url"]
        self.assertTrue(
            public_url.startswith(
                "https://example.supabase.co/storage/v1/object/public/product-images/"
            )
        )
        upload.assert_awaited_once()
        self.assertEqual(upload.await_args.kwargs["content"], image_data)
        self.assertEqual(upload.await_args.kwargs["headers"]["apikey"], "test-secret")

    def test_rejects_unsupported_or_invalid_images_before_storage(self):
        upload = AsyncMock()
        invalid_uploads = [
            ("image/svg+xml", b"<svg></svg>", 415),
            ("image/png", b"not a png", 415),
            ("image/png", b"\x89PNG\r\n\x1a\n" + b"x" * (4 * 1024 * 1024), 413),
        ]

        with (
            patch.object(main, "SUPABASE_URL", "https://example.supabase.co"),
            patch.object(main, "SUPABASE_SERVICE_ROLE_KEY", "test-secret"),
            patch("backend.main.httpx.AsyncClient.post", upload),
        ):
            for content_type, image_data, expected_status in invalid_uploads:
                with self.subTest(content_type=content_type, expected_status=expected_status):
                    response = self.client.post(
                        "/api/product-images",
                        content=image_data,
                        headers={"Content-Type": content_type},
                    )
                    self.assertEqual(response.status_code, expected_status)

        upload.assert_not_awaited()


if __name__ == "__main__":
    unittest.main()
