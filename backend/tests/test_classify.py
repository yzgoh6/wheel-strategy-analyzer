"""Tests for classify_expiry and related utilities."""

from datetime import datetime, timedelta
from unittest.mock import patch
from wheel_analyzer import classify_expiry


class TestClassifyExpiry:
    def _date_in_n_days(self, n):
        return (datetime.today().date() + timedelta(days=n)).isoformat()

    def test_1_day_is_1w(self):
        assert classify_expiry(self._date_in_n_days(1)) == "1W"

    def test_9_days_is_1w(self):
        assert classify_expiry(self._date_in_n_days(9)) == "1W"

    def test_10_days_is_2w(self):
        assert classify_expiry(self._date_in_n_days(10)) == "2W"

    def test_18_days_is_2w(self):
        assert classify_expiry(self._date_in_n_days(18)) == "2W"

    def test_19_days_is_1m(self):
        assert classify_expiry(self._date_in_n_days(19)) == "1M"

    def test_45_days_is_1m(self):
        assert classify_expiry(self._date_in_n_days(45)) == "1M"

    def test_accepts_date_object(self):
        date_obj = datetime.today().date() + timedelta(days=5)
        assert classify_expiry(date_obj) == "1W"

    def test_accepts_string(self):
        date_str = (datetime.today().date() + timedelta(days=15)).strftime("%Y-%m-%d")
        assert classify_expiry(date_str) == "2W"
