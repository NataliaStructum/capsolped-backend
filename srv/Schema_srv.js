const { getDestination } = require('@sap-cloud-sdk/connectivity');
const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const cds = require('@sap/cds');
require('dotenv').config();
const fetch = require("node-fetch"); // Asegúrate de usar node-fetch si estás en CAP (Node.js
const https = require('https');

module.exports = async (srv) => {

    let db = cds.connect.to(srv)

    const destinationName = 'test'
    const srv_test_v2 = '/odata/v2/Catalog/'

    srv.on('test', async (req) => {

        return 'true 2'
    })

    srv.on('getClasesDoc', async req => {

        try {
            // Obtener el destino
            const destination = await getDestination({ destinationName: destinationName });

            if (!destination) {
                return req.error(400, `No se pudo obtener el destino HTTP`);
            }

            //hacer peticion
            const response = await executeHttpRequest(destination, {
                method: 'GET',
                url: `${srv_test_v2}ClasesDoc`
            });

            if (!response) {
                throw new Error(`Error: ${response.status} ${response.statusText}`);
            }

            //obtener resultado
            const result = response.data?.d?.results;

            //devolver resultado
            const transformed = result.map(item => ({
                id: item.id,
                sub: item.sub,
                descripcion: item.descripcion,
            }));

            return transformed;

        } catch (err) {
            return req.error(500, `Error al llamar servicio para clases de documentos: ${err.message}`);
        }
    });


    srv.on('BPA', async (req) => {

        const userProvided = JSON.parse(process.env.VCAP_SERVICES || "{}")["user-provided"];
        let credentials;

        if (userProvided) {
            const bpaService = userProvided.find(service => service.name === "credentials");
            credentials = bpaService?.credentials;
        }

        /*const clientId = credentials?.BPA_CLIENT_ID;
        const clientSecret = credentials?.BPA_CLIENT_SECRET;
        const tokenUrl = credentials?.BPA_TOKEN_URL;
        const apiUrl = credentials?.BPA_API_URL;
        const irpaApiKey = credentials?.BPA_API_KEY;*/

        const clientId = "sb-015012fe-577a-42fe-9fbf-ee968bb6a911!b360931|xsuaa!b120249";
        const clientSecret = "b02e2e8b-5979-4313-9694-a1170bacb189$1HLkUBoMYSWdF_7cP71J8cNiBnOkwKp0DppxO3ngNjI=";
        const tokenUrl = "https://prd-157i7nmj.authentication.eu10.hana.ondemand.com/oauth/token";
        const apiUrl = "https://spa-api-gateway-bpi-eu-prod.cfapps.eu10.hana.ondemand.com/public/irpa/runtime/v1/apiTriggers/40f69a37-0082-48e1-a928-32ca100e93cb/runs";
        const irpaApiKey = "eot0n5IyXeKUT-wWWO1eBsLyziMrDz5X";

        var datos = req.data.input;

        // Paso 1: Obtener el token

        fetch(tokenUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams({
                grant_type: "client_credentials",
                client_id: clientId,
                client_secret: clientSecret
            })
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error("Error al obtener token");
                }
                return response.json();
            })
            .then(tokenData => {
                const accessToken = tokenData.access_token;
                console.log(tokenData)
                console.log(accessToken)

                // Paso 2: Hacer POST a la automatización BPA
                return fetch(apiUrl, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${accessToken}`,
                        "irpa-api-key": irpaApiKey
                    },
                    body: datos
                });
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error("Error al llamar al API de BPA");
                }
                console.log(response)
                console.log(response.json())
                return JSON.stringify(response.json());
            })
            .then(data => {
                console.log("Respuesta de BPA:", data);
                return "Respuesta de BPA:" + data
            })
            .catch(error => {
                console.error("Error en la integración:", error);
                throw new Error("Error en la integración BPA2");
            });
    })

}