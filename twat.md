Excellent, knowing you have a MacBook M2 Air makes the instructions much more precise. The M2 chip is part of the "Apple Silicon" family, so we'll be using the specific versions of software built for it.

Here is the complete guide tailored for your machine.

---

### **\#\# Prerequisites: What to Download on Your MacBook M2 Air**

#### **1\. The Terminal App**

This is your command-line interface, and it's already installed on your Mac.

* **How to open it:** Press ⌘ (Cmd) \+ Spacebar to open Spotlight Search, type Terminal, and press Enter.

#### **2\. Homebrew**

Homebrew is the most popular package manager for macOS. It makes installing developer tools incredibly simple.

* **How to get it:** Open your Terminal and paste in this one command, then press Enter. It will guide you through the installation.  
  Bash  
  /bin/bash \-c "$(curl \-fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

#### **3\. Git**

You'll need this to download the project code.

* **How to get it:** Once Homebrew is installed, simply run this command in your Terminal:  
  Bash  
  brew install git

#### **4\. Visual Studio Code (for Apple Silicon)**

Your code editor.

* **How to get it:** Go to the [VS Code download page](https://code.visualstudio.com/download) and make sure to click the download button for **"Apple Silicon"**.

---

Now, you have a choice. The **Easy Path** only requires Docker. The **Manual Path** requires Node.js and PostgreSQL.

#### **The Easy Path Prerequisite: Docker Desktop 🐳 (Recommended)**

This is the simplest way to get everything running.

* **How to get it:** Go to the [Docker Desktop download page](https://www.docker.com/products/docker-desktop/) and click the download button for the **"Apple Chip"**. Install the downloaded .dmg file.

#### **The Manual Path Prerequisites: Node.js & PostgreSQL**

Only install these if you are *not* using Docker.

* **Node.js (via nvm):** We'll use Node Version Manager (nvm) as it's the best way to manage Node.js versions.  
  1. Install nvm by running this command in your Terminal:  
     Bash  
     curl \-o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

  2. Close and reopen your Terminal.  
  3. Install the latest Long-Term Support (LTS) version of Node.js:  
     Bash  
     nvm install \--lts

* **PostgreSQL:** The database for the application.  
  1. Install it using Homebrew:  
     Bash  
     brew install postgresql@15

  2. Start the PostgreSQL service so it's always running in the background:  
     Bash  
     brew services start postgresql@15

---

### **\#\# Step-by-Step Guide to Run the Application on macOS**

#### **Step 1: Get the Project Code**

Open your Terminal app. Use the git clone command to download the code, then navigate into the new directory.

Bash

\# Replace \<URL\_of\_your\_project\_repository\> with the actual link  
git clone \<URL\_of\_your\_project\_repository\>

\# Navigate into the project folder  
cd omni-flow

#### **Step 2: Make the Demo Script Executable**

This one-time command allows your Mac to run the setup script.

Bash

chmod \+x setup-demo.sh

#### **Step 3: Start the Application (Choose ONE Path)**

##### **Path A: The Easy Way (with Docker Desktop)**

1. **Start the Docker Desktop app.** Find it in your Applications folder. Wait for the whale icon in your top menu bar to become steady—this means it's ready.  
2. In your Terminal (make sure you are inside the omni-flow folder), run the demo script. It will build the project and start everything for you.  
   Bash  
   ./setup-demo.sh

##### **Path B: The Manual Way (without Docker)**

1. **Set up the Database:**  
   Bash  
   createdb omniflow  
   psql omniflow \< server/database/schema.sql

2. **Install Project Dependencies:**  
   Bash  
   \# Install server dependencies  
   cd server && npm install

   \# Go back and install client dependencies  
   cd ../client && npm install  
   cd ..

3. **Run the Demo Setup Script:**  
   Bash  
   ./setup-demo.sh

4. **Start the Backend and Frontend (in two separate Terminal tabs):**  
   * **In your first Terminal tab**, run the backend:  
     Bash  
     cd server && npm run dev

   * Press ⌘ (Cmd) \+ T to open a **new Terminal tab**. In this second tab, run the frontend:  
     Bash  
     cd client && npm start

---

### **\#\# Step 4: Test the Application**

Your application is now running\!

* **Open your browser** (like Safari or Chrome) and go to **http://localhost:3000** to see the frontend.  
* You can check the backend health at **http://localhost:3001/health**.

You should now see the Omni-Flow dashboard with all the demo data, ready to be tested on your MacBook Air.