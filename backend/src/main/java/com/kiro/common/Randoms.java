package com.kiro.common;

import java.security.SecureRandom;

public final class Randoms {
    private static final SecureRandom RNG = new SecureRandom();
    private static final String PASSWORD_CHARS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private Randoms() {}

    public static String password(int length) {
        return pick(PASSWORD_CHARS, length);
    }

    public static String orderCode() {
        return "KIRO" + pick(CODE_CHARS, 8);
    }

    private static String pick(String chars, int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(chars.charAt(RNG.nextInt(chars.length())));
        }
        return sb.toString();
    }
}
