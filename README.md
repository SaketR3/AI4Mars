[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/19BwrNgF)

# Summary of presentation introduction

AI4Mars is a web application that allows scientists to segment Mars terrain images into different types. Users can upload photos of Mars terrain, see their photos segmented by terrain type, and browse through their photos.

The motivation behind this project has to do with the gap between Earth-bound and space-bound autonomous driving. While autonomous driving on Earth has made great progress in recent years, as displayed by companies such as Waymo and Tesla, autonomous driving in space has lagged behind, mostly relying on human navigation or classical ML systems.

The goal of this project was to develop a computer vision model that can take images of Mars terrain as input and segment the terrain into different types. With this model, NASA scientists can then turn their Mars rover images into useful training data for training autonomous rovers. The ultimate goal is for Mars rovers to one day intelligently plan how to move with no reliance on humans, allowing for greater space exploration capabilities.

For more details view the [project proposal here](https://docs.google.com/document/d/1HrZ7ZRiXm4Td2sS7fr34IH3guJoVixG2mXXwxeYpmNU/edit?usp=sharing).

# Technical architecture

![Alt text](frontend/src/assets/technicalarchitecturediagram.jpg)

Our project consists of four components: the computer vision model, the visualizer, the backend, and the frontend.

As shown in the technical architecture diagram, when the user uploads an image, a POST request is sent with that image data to the backend, which inserts the data into the database. The backend also feeds the image to the model for segmentation, then feeds the model’s output to the visualizer for color masking. The color masked image is then stored in the database, and also sent to the frontend.

# Installation instructions

## Backend

- Navigate to the `backend` directory
- Create a virtual environment by running `py -3 -m venv .venv` (Windows) or `python3 -m venv .venv` (Linux/macOS)
- Activate the virtual environment by running `.venv\Scripts\activate` (Windows) or `. .venv/bin/activate` (Linux/macOS)
- Install the relevent dependencies by running `pip install -r requirements.txt`
- Create a file in the `backend` directory called `.env`
- In the `.env` file, type `MONGO_URI = `, then paste in your MongoDB URI. **Please note that our database is private, so you won't be able to do this or run the backend unless you're a member of our team.**
- On a new line in the `.env` file, type `HF_ACCESS_TOKEN = `, then paste in your Hugging Face Hub API key.
- Run the backend by running `fastapi dev main.py`. **Again, please note that our database is private so the backend will not work unless you're a member of our team.**

## Frontend

- Install Node.js on your computer
- Navigate to the `frontend` directory
- Install the relevent dependencies by running `npm install`
- Run the frontend by running `npm run dev`

# Group members & their roles

Member: Urja Ujjawal, NetID: uvats2, Role: Mentor

Member: Saket Reddy, NetID: saketr3
Role: Saket worked on unifying the model architecture & deployment

Member: Minsuk Choi, NetID: minsuk4
Role: Minsuk worked on the visualizer & integrating the model predictions

Member: Madhav Agrawal, NetID: madhav5
Role: Madhav worked on the decoder & image deletion functionality

Member: Tianbai Yu, NetID: tianbai2
Role: Tianbai worked on the model & image upload functionality
