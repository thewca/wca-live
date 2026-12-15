import { Box, Typography, Grid } from "@mui/material";
import errorImage from "../Error/error.svg";

function NotFound() {
  return (
    <Box sx={{ width: "100%", py: 4 }}>
      <Grid container direction="column" spacing={2} alignItems="center">
        <Grid item>
          <Typography variant="h5">Page not found</Typography>
        </Grid>
        <Grid item>
          <Box
            component="img"
            src={errorImage}
            height={300}
            alt="not found"
            sx={{ maxWidth: "100%" }}
          />
        </Grid>
        <Grid item>
          <Typography variant="subtitle1" align="center">
            The page you are looking for does not exist.
            <br />
            If you followed this link from the WCA website, the competition has
            probably not been imported to WCA Live yet.
          </Typography>
        </Grid>
      </Grid>
    </Box>
  );
}

export default NotFound;
