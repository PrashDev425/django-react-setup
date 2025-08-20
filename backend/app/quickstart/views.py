from rest_framework.views import APIView
from rest_framework.response import Response

class FruitsList(APIView):
    def get(self, request):
        fruits = ["Apple", "Banana", "Orange", "Mango"]
        return Response(fruits)
