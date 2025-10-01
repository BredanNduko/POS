POS Server (Django + DRF)
-------------------------
Quick start (Windows - using py):
1. cd server
2. py -m venv venv
3. venv\Scripts\activate
4. py -m pip install -r requirements.txt
5. py manage.py makemigrations
6. py manage.py migrate
7. py manage.py createsuperuser   # optional
8. py manage.py runserver
API root will be available at http://127.0.0.1:8000/api/
