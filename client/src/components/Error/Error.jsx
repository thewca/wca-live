import { Box, Typography, Grid } from "@mui/material";
import errorImage from "./error.svg";
import { apolloErrorToMessage } from "../../lib/errors";

function Error({ error, title = "Oh dear!", children }) {
  return (
    <Box sx={{ width: "100%", py: 4, px: 2 }}>
      <Grid container direction="column" spacing={2} alignItems="center">
        <Grid item>
          <Typography variant="h5" component="h1">
            {title}
          </Typography>
        </Grid>
        <Grid item>
          <Box
            component="img"
            src={errorImage}
            height={300}
            alt=""
            sx={{ maxWidth: "100%" }}
          />
        </Grid>
        <Grid item>
          <Typography variant="subtitle1" align="center">
            {children ?? apolloErrorToMessage(error)}
          </Typography>
        </Grid>
      </Grid>
    </Box>
  );
}

export default Error;
