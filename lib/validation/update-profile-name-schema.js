import { createUserSchema } from "./create-user-schema.js";


export const updateProfileNameSchema = createUserSchema
    .pick({ name: true });