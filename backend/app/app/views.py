# app/views.py
import os
from django.views.generic import View
from django.http import HttpResponse
from django.conf import settings

class ReactView(View):
    def get(self, request, *args, **kwargs):
        try:
            with open(os.path.join(settings.BASE_DIR, 'frontend/build', 'index.html')) as f:
                return HttpResponse(f.read())
        except FileNotFoundError:
            return HttpResponse(
                "React build not found. Run `npm run build` in frontend folder.",
                status=501,
            )
