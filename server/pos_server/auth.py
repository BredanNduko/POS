from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.throttling import ScopedRateThrottle


class LoginView(ObtainAuthToken):
    """POST username and password, get back a token to send with every other request."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'
