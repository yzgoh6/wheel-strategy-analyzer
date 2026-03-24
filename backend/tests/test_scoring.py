"""Tests for scoring, Kelly criterion, and utility functions."""

import math
import pytest
from wheel_analyzer import safe_float, kelly_fraction, score_option


class TestSafeFloat:
    def test_normal_value(self):
        assert safe_float(3.14) == 3.14

    def test_string_number(self):
        assert safe_float("2.5") == 2.5

    def test_nan(self):
        assert safe_float(float("nan")) == 0.0

    def test_inf(self):
        assert safe_float(float("inf")) == 0.0

    def test_none(self):
        assert safe_float(None) == 0.0

    def test_custom_default(self):
        assert safe_float(None, default=-1.0) == -1.0

    def test_invalid_string(self):
        assert safe_float("abc") == 0.0


class TestKellyFraction:
    def test_positive_edge(self):
        # win_prob=0.8, win_return=0.5, loss_return=0.5: strong positive edge
        k = kelly_fraction(0.8, 0.5, 0.5)
        assert k > 0

    def test_zero_loss_return(self):
        assert kelly_fraction(0.5, 0.1, 0) == 0.0

    def test_capped_at_25_percent(self):
        k = kelly_fraction(0.99, 10.0, 0.01)
        assert k == 0.25

    def test_no_negative(self):
        k = kelly_fraction(0.1, 0.01, 0.99)
        assert k >= 0.0

    def test_fair_bet(self):
        # 50/50 with equal win/loss should give 0
        k = kelly_fraction(0.5, 1.0, 1.0)
        assert k == 0.0


class TestScoreOption:
    def test_score_in_range(self):
        row = {"premium_yield": 1.5, "delta": -0.25, "kelly": 0.08, "volume": 200}
        score = score_option(row, hv_rank=50)
        assert 0 <= score <= 100

    def test_higher_yield_higher_score(self):
        base = {"delta": -0.25, "kelly": 0.08, "volume": 200}
        low = score_option({**base, "premium_yield": 0.5}, hv_rank=50)
        high = score_option({**base, "premium_yield": 2.5}, hv_rank=50)
        assert high > low

    def test_higher_volume_higher_score(self):
        base = {"premium_yield": 1.0, "delta": -0.25, "kelly": 0.08}
        low = score_option({**base, "volume": 10}, hv_rank=50)
        high = score_option({**base, "volume": 500}, hv_rank=50)
        assert high > low

    def test_max_score_with_caps(self):
        row = {"premium_yield": 5.0, "delta": -0.01, "kelly": 0.25, "volume": 1000}
        score = score_option(row, hv_rank=100)
        # delta_safety = 1 - (0.01/0.50) = 0.98, so score is slightly under 100
        assert score >= 99.0

    def test_zero_everything(self):
        row = {"premium_yield": 0, "delta": 0, "kelly": 0, "volume": 0}
        score = score_option(row, hv_rank=0)
        # delta_safety = 1.0 (zero delta is safest), so score should be 25
        assert score == 25.0
