"""Tests for Black-Scholes helpers: bs_price, bs_delta, implied_vol, bs_pop."""

import math
import pytest
from wheel_analyzer import bs_price, bs_delta, implied_vol, bs_pop


class TestBsPrice:
    def test_atm_call_price_positive(self):
        price = bs_price(100, 100, 0.25, 0.05, 0.20, "call")
        assert price > 0

    def test_atm_put_price_positive(self):
        price = bs_price(100, 100, 0.25, 0.05, 0.20, "put")
        assert price > 0

    def test_put_call_parity(self):
        S, K, T, r, sigma = 100, 100, 0.25, 0.05, 0.20
        call = bs_price(S, K, T, r, sigma, "call")
        put = bs_price(S, K, T, r, sigma, "put")
        # C - P = S - K * e^(-rT)
        parity = S - K * math.exp(-r * T)
        assert abs((call - put) - parity) < 1e-6

    def test_deep_itm_put_near_intrinsic(self):
        price = bs_price(80, 100, 0.01, 0.05, 0.20, "put")
        assert price >= 19.9  # Should be near intrinsic of 20

    def test_expired_returns_intrinsic(self):
        assert bs_price(100, 110, 0, 0.05, 0.20, "put") == 10.0
        assert bs_price(100, 110, 0, 0.05, 0.20, "call") == 0.0
        assert bs_price(110, 100, 0, 0.05, 0.20, "call") == 10.0

    def test_zero_vol_returns_intrinsic(self):
        assert bs_price(100, 110, 0.25, 0.05, 0, "put") == 10.0


class TestBsDelta:
    def test_atm_call_delta_near_half(self):
        delta = bs_delta(100, 100, 0.25, 0.05, 0.20, "call")
        assert 0.45 < delta < 0.60

    def test_atm_put_delta_near_neg_half(self):
        delta = bs_delta(100, 100, 0.25, 0.05, 0.20, "put")
        assert -0.55 < delta < -0.40

    def test_deep_otm_put_delta_near_zero(self):
        delta = bs_delta(100, 50, 0.25, 0.05, 0.20, "put")
        assert abs(delta) < 0.01

    def test_deep_itm_call_delta_near_one(self):
        delta = bs_delta(200, 100, 0.25, 0.05, 0.20, "call")
        assert delta > 0.99

    def test_expired_delta(self):
        assert bs_delta(100, 110, 0, 0.05, 0.20, "put") == -1.0
        assert bs_delta(120, 110, 0, 0.05, 0.20, "put") == 0.0


class TestImpliedVol:
    def test_round_trip(self):
        """Compute price from known vol, then recover vol."""
        S, K, T, r, sigma = 100, 95, 0.25, 0.05, 0.30
        price = bs_price(S, K, T, r, sigma, "put")
        recovered = implied_vol(price, S, K, T, r, "put")
        assert abs(recovered - sigma) < 0.001

    def test_round_trip_call(self):
        S, K, T, r, sigma = 100, 105, 0.5, 0.05, 0.25
        price = bs_price(S, K, T, r, sigma, "call")
        recovered = implied_vol(price, S, K, T, r, "call")
        assert abs(recovered - sigma) < 0.001

    def test_zero_when_expired(self):
        assert implied_vol(5.0, 100, 105, 0, 0.05, "put") == 0.0

    def test_zero_when_below_intrinsic(self):
        assert implied_vol(0.005, 100, 95, 0.1, 0.05, "put") == 0.0


class TestBsPop:
    def test_otm_put_pop_above_half(self):
        pop = bs_pop(100, 90, 0.25, 0.05, 0.25, "put")
        assert pop > 0.5  # OTM put, probability should be > 50%

    def test_atm_pop_near_half(self):
        pop = bs_pop(100, 100, 0.25, 0.05, 0.25, "put")
        assert 0.40 < pop < 0.60

    def test_expired_pop(self):
        assert bs_pop(100, 90, 0, 0.05, 0.25, "put") == 1.0
        assert bs_pop(80, 90, 0, 0.05, 0.25, "put") == 0.0

    def test_call_pop(self):
        pop = bs_pop(100, 110, 0.25, 0.05, 0.25, "call")
        assert pop > 0.5  # OTM call
