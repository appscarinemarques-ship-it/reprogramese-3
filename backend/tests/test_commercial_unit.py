from datetime import datetime, timezone
from routes.commercial import add_months, PLANS

def test_prices():
    assert {k:v['cents'] for k,v in PLANS.items()} == {'founder':9700,'annual':14700,'monthly':2700}

def test_calendar():
    assert add_months(datetime(2024,1,31,tzinfo=timezone.utc),1).day == 29
    assert add_months(datetime(2024,2,29,tzinfo=timezone.utc),12).day == 28
