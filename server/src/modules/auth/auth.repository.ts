import { User } from "./auth.schema.ts";
import type { RegisterUserInput } from "./auth.validation.ts";

const findUserByEmail = async (email: string) => {
  return await User.findOne({ email });
};

const findUserById = async (id: string) => {
  return await User.findById(id).select("-password -refreshToken").lean();
};

const findUserDocumentById = async (id: string) => {
  return await User.findById(id);
};

const clearRefreshToken =async(id:string)=>{
  await User.findByIdAndUpdate(id, {
    refreshToken:null
  })
}

const registerUser = async (data: RegisterUserInput) => {
  const { age, ...rest } = data;
  return await User.create(age !== undefined ? { ...rest, age } : rest);
};

export {
  findUserByEmail,
  findUserById,
  findUserDocumentById,
  registerUser,
  clearRefreshToken,
};
