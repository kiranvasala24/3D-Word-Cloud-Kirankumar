import os
import sys

# Add the backend directory to sys.path so its modules can be imported
backend_dir = os.path.join(os.path.dirname(__file__), "..", "backend")
sys.path.append(backend_dir)

from main import app
