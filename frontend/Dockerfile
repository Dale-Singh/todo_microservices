# Use Node.js to build the React app
FROM node:18-alpine

# Set working directory inside the container
WORKDIR /app

# Copy package.json first (for better Docker caching)
COPY package.json ./

# Install dependencies using npm (package manager)
RUN npm install

# Copy all files from local frontend/ (first dot) to the working directory of the container (second dot)
COPY . .

# Build the React app for production
RUN npm run build

# Keep container running to share build files with nginx
CMD ["tail", "-f", "/dev/null"]
