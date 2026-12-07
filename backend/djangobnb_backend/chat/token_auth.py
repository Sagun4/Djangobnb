import logging
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.middleware import BaseMiddleware
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.tokens import AccessToken

from useraccount.models import User

logger = logging.getLogger(__name__)


@database_sync_to_async
def get_user(token_key):
    if not token_key:
        return AnonymousUser()
    try:
        token = AccessToken(token_key)
        user_id = token.payload['user_id']
        return User.objects.get(pk=user_id)
    except Exception as exc:
        logger.debug("TokenAuthMiddleware: Token verification failed: %s", exc)
        return AnonymousUser()


class TokenAuthMiddleware(BaseMiddleware):
    async def __call__(self, scope, receive, send):
        query_string = scope.get('query_string', b'').decode()
        query = parse_qs(query_string)
        token_key = query.get('token', [None])[0]
        scope['user'] = await get_user(token_key)
        return await self.inner(scope, receive, send)
