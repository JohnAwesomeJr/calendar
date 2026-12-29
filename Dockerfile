FROM php:8.3-apache
RUN docker-php-ext-install mysqli pdo pdo_mysql
RUN docker-php-ext-install calendar
COPY apache-security.conf /etc/apache2/conf-available/calendar-security.conf
RUN a2enconf calendar-security && \
    printf 'display_errors=Off\nlog_errors=On\n' > /usr/local/etc/php/conf.d/calendar-errors.ini