FROM php:8.1-apache

# Install MySQL PDO extension
RUN docker-php-ext-install pdo pdo_mysql

# Enable Apache mod_rewrite for clean URLs
RUN a2enmod rewrite

# Set working directory
WORKDIR /var/www/html

# Copy PHP source code
COPY . /var/www/html/

# Set proper permissions
RUN chown -R www-data:www-data /var/www/html/