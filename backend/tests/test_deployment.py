import pytest
from routes.deployment import validate_deployment, checkout_enabled, valid_origin

BASE = {'ENVIRONMENT':'production','JWT_SECRET':'a'*48,'REQUIRE_PAID_ACCESS':'true','CORS_ORIGINS':'https://app.example.com'}
PAY = {'ENABLE_CHECKOUT':'true','PUBLIC_APP_URL':'https://app.example.com','MP_ACCESS_TOKEN':'test-placeholder','MP_COLLECTOR_ID':'123','MP_WEBHOOK_SECRET':'test-placeholder'}

def test_default_closed():
    assert not checkout_enabled({})
    validate_deployment(BASE)

@pytest.mark.parametrize('override', [{'JWT_SECRET':'short'}, {'JWT_SECRET':'local-only-'+'a'*40}, {'REQUIRE_PAID_ACCESS':'false'}, {'CORS_ORIGINS':'*'}, {'CORS_ORIGINS':'http://example.com'}])
def test_bad_production(override):
    with pytest.raises(RuntimeError): validate_deployment(BASE | override)

def test_checkout_requires_homologation():
    with pytest.raises(RuntimeError): validate_deployment(BASE | PAY)
    with pytest.raises(RuntimeError): validate_deployment(BASE | PAY | {'COMMERCIAL_HOMOLOGATED':'true'})
    legal = {'RP_LEGAL_VERSION':'1.0','RP_LEGAL_TERMS_URL':'https://app.example.com/docs/terms-v1','RP_LEGAL_PRIVACY_URL':'https://app.example.com/docs/privacy-v1','RP_LEGAL_APPROVED':'true'}
    validate_deployment(BASE | PAY | {'COMMERCIAL_HOMOLOGATED':'true'} | legal)

@pytest.mark.parametrize('override',[{'MP_WEBHOOK_SECRET':''},{'MP_ACCESS_TOKEN':''},{'MP_COLLECTOR_ID':'abc'},{'PUBLIC_APP_URL':'http://example.com'},{'PUBLIC_APP_URL':'https://example.com/path'}])
def test_checkout_configuration(override):
    with pytest.raises(RuntimeError): validate_deployment(PAY | override)

@pytest.mark.parametrize('url',['https://user:pass@example.com','https://example.com?x=1','https://example.com:bad','https://example.com#x'])
def test_invalid_origin(url):
    assert not valid_origin(url)
