FROM fluent/fluentd:v1.16-1

# Use root account to install plugins
USER root

# Install Redis plugin for Fluentd
RUN apk add --no-cache --update build-base ruby-dev \
 && gem install fluent-plugin-redis \
 && gem sources --clear-all \
 && apk del build-base ruby-dev \
 && rm -rf /tmp/* /var/tmp/* /usr/lib/ruby/gems/*/cache/*.gem

USER fluent
