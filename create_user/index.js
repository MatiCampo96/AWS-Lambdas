import { v4 as uuidv4 } from 'uuid';
import AWS from 'aws-sdk';
import bcrypt from 'bcryptjs';

const dynamo = new AWS.DynamoDB.DocumentClient();
// Nombre de la tabla predefinida en el lab
const TABLE_NAME = process.env.TABLE_NAME || "plataforma";

export const handler = async (event) => {
  try {
    const body = JSON.parse(event.body);

    const username = body.username;
    const password = body.password;
    const email = body.email;

    if (!username || !password) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Username y password son obligatorios" }),
      };
    }

    // Generar un ID simple
    const userId = uuidv4(); 

    // Encriptar la password
    const passwordHash = bcrypt.hashSync(password, 10);

    // Item para DynamoDB
    const item = {
      PK: `USER#${userId}`,
      SK: "METADATA",
      username,
      email,
      passwordHash,
      createdAt: new Date().toISOString()
    };

    // Guardar en DynamoDB
    await dynamo.put({
      TableName: TABLE_NAME,
      Item: item,
      ConditionExpression: "attribute_not_exists(PK)" // evita sobrescribir
    }).promise();

    return {
      statusCode: 201,
      body: JSON.stringify({ message: "Usuario creado", userId }),
    };

  } catch (error) {
    console.error("Error al crear usuario:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Error interno" }),
    };
  }
};
