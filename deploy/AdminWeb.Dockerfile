FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /code
COPY Directory.Build.props ./
COPY src/ src/
RUN dotnet publish src/NaijaBudget.AdminWeb -c Release -o /out
RUN dotnet publish src/NaijaBudget.Worker -c Release -o /migrate
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /out .
COPY --from=build /migrate /migrate
COPY deploy/001.sql deploy/start.sh ./
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["sh","start.sh"]
